if (!requireAuth()) throw new Error('Not logged in');

const user = getUser();
const isOwner = user && user.role === 'owner';
const isAdmin = user && user.role === 'admin';

document.getElementById('userName').textContent =
  (user && (user.fullName || user.email)) || '';

let allUnits = [];
let allProps = [];
let currentUnit = null;

// --- PAGINATION UNIT ---
let unitPage = 1;
let unitPerPage = 12;
let unitSearchQuery = '';

function updateUnitPerPage() {
  unitPerPage = window.innerWidth <= 768 ? 5 : 12;
}

updateUnitPerPage();

window.addEventListener('resize', function () {
  const oldPerPage = unitPerPage;
  updateUnitPerPage();
  if (oldPerPage !== unitPerPage) {
    unitPage = 1;
    renderTable();
  }
});
// --- END PAGINATION ---

// =========================================
// FILTER UNIT (SEARCH)
// =========================================
function getFilteredUnits() {
  const q = unitSearchQuery.trim().toLowerCase();
  if (!q) return allUnits;
  return allUnits.filter(function (u) {
    const name = String(u.name || '').toLowerCase();
    const type = String(u.type || '').toLowerCase();
    return name.indexOf(q) !== -1 || type.indexOf(q) !== -1;
  });
}

// =========================================
// HAPUS PLACEHOLDER MODAL UNIT
// =========================================
function clearUnitModalPlaceholders() {
  ['unitName', 'unitType', 'unitRoomCount'].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.removeAttribute('placeholder');
  });
}
clearUnitModalPlaceholders();

// =========================================
// CUSTOM CONFIRM (DARK MODAL)
// =========================================
function customConfirm(message, options = {}) {
  return new Promise(function (resolve) {
    const title = options.title || 'Konfirmasi';
    const confirmText = options.confirmText || 'Ya, Lanjutkan';
    const cancelText = options.cancelText || 'Batal';
    const confirmColor = options.confirmColor || '#ef4444';

    const overlay = document.createElement('div');
    overlay.id = 'customConfirmOverlay';
    overlay.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: 10020;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: rgba(0, 0, 0, 0.65);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      animation: confirmFadeIn 0.18s ease;
    `;

    const modal = document.createElement('div');
    modal.style.cssText = `
      width: 100%;
      max-width: 380px;
      background: #1E293B;
      border: 1px solid #334155;
      border-radius: 16px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
      padding: 22px;
      box-sizing: border-box;
      animation: confirmPopIn 0.2s ease;
      font-family: 'Plus Jakarta Sans', sans-serif;
      color: #F8FAFC;
    `;

    modal.innerHTML = `
      <div style="display:flex; align-items:center; gap:12px; margin-bottom:12px;">
        <div style="
          width: 38px;
          height: 38px;
          border-radius: 10px;
          background: ${confirmColor}1f;
          color: ${confirmColor};
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          font-weight: 800;
          font-size: 18px;
        ">!</div>
        <div style="font-size: 16px; font-weight: 800; color: #F8FAFC;">
          ${title}
        </div>
      </div>

      <div style="
        font-size: 13px;
        line-height: 1.6;
        color: #94A3B8;
        margin-bottom: 20px;
        word-break: break-word;
      ">
        ${message}
      </div>

      <div style="display:flex; justify-content:flex-end; gap:10px;">
        <button type="button" id="confirmCancelBtn" style="
          padding: 10px 16px;
          border-radius: 10px;
          border: 1px solid #475569;
          background: transparent;
          color: #CBD5E1;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          font-family: inherit;
        ">${cancelText}</button>

        <button type="button" id="confirmOkBtn" style="
          padding: 10px 16px;
          border-radius: 10px;
          border: none;
          background: ${confirmColor};
          color: #FFFFFF;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          font-family: inherit;
        ">${confirmText}</button>
      </div>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    const cancelBtn = modal.querySelector('#confirmCancelBtn');
    const okBtn = modal.querySelector('#confirmOkBtn');

    function cleanup(result) {
      document.removeEventListener('keydown', onKeyDown);
      overlay.remove();
      resolve(result);
    }

    function onKeyDown(e) {
      if (e.key === 'Escape') cleanup(false);
      if (e.key === 'Enter') cleanup(true);
    }

    cancelBtn.addEventListener('click', function () { cleanup(false); });
    okBtn.addEventListener('click', function () { cleanup(true); });

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) cleanup(false);
    });

    document.addEventListener('keydown', onKeyDown);

    setTimeout(function () { okBtn.focus(); }, 30);
  });
}

// =========================================
// CUSTOM SELECT GLASS (UNTUK PROPERTI DI MODAL UNIT)
// =========================================
const unitCustomSelects = {};

function enhanceUnitSelectNative(selectId) {
  const select = document.getElementById(selectId);
  if (!select || select.dataset.enhanced === '1') return;

  select.dataset.enhanced = '1';

  const parent = select.parentElement;
  const wrapper = document.createElement('div');
  wrapper.style.cssText = 'position: relative; width: 100%;';
  parent.insertBefore(wrapper, select);
  wrapper.appendChild(select);
  select.style.display = 'none';

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.style.cssText = `
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 0.75rem 1rem;
    border-radius: 10px;
    background-color: rgba(15,23,42,0.55);
    border: 1px solid rgba(255,255,255,0.12);
    color: #F8FAFC;
    font-size: 0.875rem;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    text-align: left;
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    box-sizing: border-box;
    transition: border-color 0.2s;
  `;

  const labelSpan = document.createElement('span');
  labelSpan.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
  const arrowSpan = document.createElement('span');
  arrowSpan.textContent = '▼';
  arrowSpan.style.cssText = 'opacity:.6;font-size:10px;margin-left:8px;flex-shrink:0;line-height:1;';

  trigger.appendChild(labelSpan);
  trigger.appendChild(arrowSpan);
  wrapper.appendChild(trigger);

  const dropdown = document.createElement('div');
  dropdown.style.cssText = `
    display: none;
    position: fixed;
    z-index: 10060;
    background: linear-gradient(165deg, rgba(30,41,59,0.86) 0%, rgba(15,23,42,0.92) 100%);
    border: 1px solid rgba(255,255,255,0.16);
    border-radius: 14px;
    padding: 6px;
    box-shadow: 0 18px 40px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.15);
    backdrop-filter: blur(30px) saturate(180%);
    -webkit-backdrop-filter: blur(30px) saturate(180%);
    color: #F8FAFC;
    font-family: 'Plus Jakarta Sans', sans-serif;
    box-sizing: border-box;
  `;
  document.body.appendChild(dropdown);

  function updateLabel() {
    const opt = select.options[select.selectedIndex];
    labelSpan.textContent = opt ? opt.textContent : '';
  }

  function closeAllCustomSelects() {
    Object.values(unitCustomSelects).forEach(ref => {
      if (ref && ref.dropdown) ref.dropdown.style.display = 'none';
    });
  }

  function openDropdown() {
    closeAllCustomSelects();

    const rect = trigger.getBoundingClientRect();
    const width = rect.width;

    let left = rect.left;
    let top = rect.bottom + 6;
    if (left + width > window.innerWidth - 10) left = window.innerWidth - width - 10;
    const estH = Math.min(240, 16 + select.options.length * 44);
    if (top + estH > window.innerHeight - 10) top = rect.top - estH - 6;
    left = Math.max(10, left);
    top = Math.max(10, top);

    dropdown.style.width = width + 'px';
    dropdown.style.left = left + 'px';
    dropdown.style.top = top + 'px';

    dropdown.innerHTML = '';
    Array.from(select.options).forEach(opt => {
      const isSel = opt.value === select.value;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = (isSel ? '▸ ' : '') + opt.textContent;
      btn.style.cssText = `
        display: block;
        width: 100%;
        min-height: 40px;
        box-sizing: border-box;
        text-align: left;
        padding: 10px 12px;
        border-radius: 9px;
        border: none;
        background: ${isSel ? 'rgba(99,102,241,0.28)' : 'transparent'};
        color: #F8FAFC;
        font-size: 13px;
        font-weight: ${isSel ? '700' : '500'};
        cursor: pointer;
        font-family: inherit;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      `;
      btn.addEventListener('mouseenter', () => {
        btn.style.background = 'rgba(255,255,255,0.08)';
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.background = isSel ? 'rgba(99,102,241,0.28)' : 'transparent';
      });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        select.value = opt.value;
        updateLabel();
        dropdown.style.display = 'none';
        select.dispatchEvent(new Event('change', { bubbles: true }));
      });
      dropdown.appendChild(btn);
    });

    dropdown.style.display = 'block';
  }

  trigger.addEventListener('click', function (e) {
    e.stopPropagation();
    if (dropdown.style.display === 'block') {
      dropdown.style.display = 'none';
    } else {
      openDropdown();
    }
  });

  document.addEventListener('click', function (e) {
    if (!dropdown.contains(e.target) && !trigger.contains(e.target)) {
      dropdown.style.display = 'none';
    }
  });

  window.addEventListener('resize', function () {
    dropdown.style.display = 'none';
  });

  unitCustomSelects[selectId] = { trigger, dropdown, labelSpan, updateLabel, select };
  updateLabel();
}

function syncUnitCustomSelectLabels() {
  Object.values(unitCustomSelects).forEach(ref => {
    if (ref && typeof ref.updateLabel === 'function') ref.updateLabel();
  });
}

function closeAllUnitCustomSelects() {
  Object.values(unitCustomSelects).forEach(ref => {
    if (ref && ref.dropdown) ref.dropdown.style.display = 'none';
  });
}

// =========================================
// CSS PAGINATION + HILANGKAN GARIS SCROLL
// + HILANGKAN GLOW TOMBOL TAMBAH UNIT
// + AUTOFILL GELAP
// + ANIMASI CONFIRM
// + iOS LIQUID GLASS THEME
// + CARD VIEW (HP 1 KOLOM, PC 4 KOLOM × 3 BARIS)
// + SEARCH INPUT STYLE
// =========================================
if (!document.getElementById('unit-pagination-css')) {
  const style = document.createElement('style');
  style.id = 'unit-pagination-css';
  style.innerHTML = `
    /* Hilangkan garis scrollbar di semua elemen (Chrome/Edge/Safari) */
    ::-webkit-scrollbar {
      display: none !important;
      width: 0 !important;
      height: 0 !important;
    }

    /* Firefox & IE/Edge lama */
    * {
      scrollbar-width: none !important;
      -ms-overflow-style: none !important;
    }

    html, body {
      overflow-x: hidden !important;
    }

    main {
      position: relative !important;
      min-height: calc(100vh - 73px) !important;
      min-height: calc(100dvh - 73px) !important;
      padding-bottom: 85px !important;
    }

    #unitPaginationContainer {
      position: absolute !important;
      bottom: 15px !important;
      right: 40px !important;
      display: flex !important;
      justify-content: flex-end !important;
      align-items: center !important;
      gap: 4px !important;
      margin: 0 !important;
      padding: 0 !important;
      z-index: 50 !important;
      background: transparent !important;
      border: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      box-shadow: none !important;
    }

    /* Hilangkan efek putih / glow / shadow di tombol + Tambah Unit */
    [onclick="openAddUnit()"],
    [onclick="openAddUnit()"]:hover,
    [onclick="openAddUnit()"]:focus,
    [onclick="openAddUnit()"]:active,
    [onclick="openAddUnit()"] * {
      box-shadow: none !important;
      filter: none !important;
      text-shadow: none !important;
      --tw-shadow: 0 0 #0000 !important;
      --tw-shadow-colored: 0 0 #0000 !important;
      --tw-ring-shadow: 0 0 #0000 !important;
    }

    /* Paksa input modal tetap gelap */
    #modalAddUnit input,
    #modalAddUnit select,
    #modalAddUnit textarea,
    #modalIcal input,
    #modalIcal select,
    #modalIcal textarea {
      background-color: #0F172A !important;
      color: #F8FAFC !important;
      border-color: #475569 !important;
      -webkit-text-fill-color: #F8FAFC !important;
      caret-color: #F8FAFC !important;
    }

    /* Autofill tetap gelap (Chrome/Edge/Safari) */
    input:-webkit-autofill,
    input:-webkit-autofill:hover,
    input:-webkit-autofill:focus,
    input:-webkit-autofill:active,
    select:-webkit-autofill,
    textarea:-webkit-autofill,
    input:autofill,
    select:autofill,
    textarea:autofill {
      -webkit-box-shadow: 0 0 0 1000px #0F172A inset !important;
      box-shadow: 0 0 0 1000px #0F172A inset !important;
      -webkit-text-fill-color: #F8FAFC !important;
      color: #F8FAFC !important;
      caret-color: #F8FAFC !important;
      border-color: #475569 !important;
      transition: background-color 99999s ease-in-out 0s !important;
    }

    @keyframes confirmFadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes confirmPopIn {
      from { opacity: 0; transform: translateY(8px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    /* =========================================
       iOS LIQUID GLASS THEME
       ========================================= */

    /* Table container — glass */
    .glass-card {
      background-color: transparent !important;
      background-image: linear-gradient(
        160deg,
        rgba(255,255,255,0.10) 0%,
        rgba(255,255,255,0.03) 50%,
        rgba(255,255,255,0.06) 100%
      ) !important;
      backdrop-filter: blur(40px) saturate(190%) !important;
      -webkit-backdrop-filter: blur(40px) saturate(190%) !important;
      border: 1px solid rgba(255,255,255,0.14) !important;
      border-radius: 24px !important;
      box-shadow:
        inset 0 1px 0 rgba(255,255,255,0.22),
        inset 0 -1px 0 rgba(0,0,0,0.55),
        0 20px 50px rgba(0,0,0,0.60),
        0 8px 20px rgba(0,0,0,0.45) !important;
    }

    /* Table header + rows */
    .glass-card thead {
      background-color: rgba(255,255,255,0.05) !important;
      border-bottom: 1px solid rgba(255,255,255,0.08) !important;
    }

    .glass-card tbody tr {
      background-color: transparent !important;
      border-bottom-color: rgba(255,255,255,0.06) !important;
    }

    .glass-card tbody tr:hover {
      background-color: rgba(255,255,255,0.05) !important;
    }

    /* Modals — glass */
    #modalAddUnit > div,
    #modalIcal > div {
      background-color: transparent !important;
      background-image: linear-gradient(
        160deg,
        rgba(255,255,255,0.12) 0%,
        rgba(255,255,255,0.04) 50%,
        rgba(255,255,255,0.08) 100%
      ) !important;
      backdrop-filter: blur(44px) saturate(190%) !important;
      -webkit-backdrop-filter: blur(44px) saturate(190%) !important;
      border: 1px solid rgba(255,255,255,0.16) !important;
      box-shadow:
        inset 0 1px 0 rgba(255,255,255,0.24),
        inset 0 -1px 0 rgba(0,0,0,0.55),
        0 24px 60px rgba(0,0,0,0.65) !important;
    }

    /* Inputs inside modals — semi transparan */
    #modalAddUnit input,
    #modalAddUnit select,
    #modalAddUnit textarea,
    #modalIcal input,
    #modalIcal select,
    #modalIcal textarea {
      background-color: rgba(15,23,42,0.55) !important;
      border-color: rgba(255,255,255,0.12) !important;
      backdrop-filter: blur(10px) !important;
      -webkit-backdrop-filter: blur(10px) !important;
    }

    /* Owner sync button — glass */
    #ownerSyncAllBtn {
      background-color: transparent !important;
      background-image: linear-gradient(
        160deg,
        rgba(99,102,241,0.85) 0%,
        rgba(79,70,229,0.75) 100%
      ) !important;
      backdrop-filter: blur(20px) saturate(180%) !important;
      -webkit-backdrop-filter: blur(20px) saturate(180%) !important;
      border: 1px solid rgba(255,255,255,0.18) !important;
      box-shadow:
        inset 0 1px 0 rgba(255,255,255,0.28),
        0 12px 30px rgba(79,70,229,0.45) !important;
    }

    /* =========================================
       CARD VIEW (SEMUA LAYAR)
       - HP (<=768px)  : 1 kolom  (TIDAK BERUBAH)
       - PC  (>768px)  : 4 kolom × 3 baris (12 card)
       ========================================= */
    #unitTableWrap { display: none !important; }
    #unitCardList { display: block !important; }

    /* PC: grid 4 kolom × 3 baris (HP tidak kena) */
    @media (min-width: 769px) {
      #unitCardList {
        display: grid !important;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 12px;
        align-items: start;
      }
      #unitCardList .unit-card {
        margin-bottom: 0 !important;
      }
    }

    .unit-card {
      background-image: linear-gradient(
        160deg,
        rgba(255,255,255,0.10) 0%,
        rgba(255,255,255,0.03) 50%,
        rgba(255,255,255,0.06) 100%
      );
      backdrop-filter: blur(40px) saturate(190%);
      -webkit-backdrop-filter: blur(40px) saturate(190%);
      border: 1px solid rgba(255,255,255,0.14);
      border-radius: 20px;
      box-shadow:
        inset 0 1px 0 rgba(255,255,255,0.22),
        inset 0 -1px 0 rgba(0,0,0,0.55),
        0 20px 50px rgba(0,0,0,0.60);
      padding: 14px;
      margin-bottom: 12px;
    }
    .unit-card:last-child { margin-bottom: 0; }

    /* Field row: label kiri, value kanan */
    .unit-card-field {
      display: grid;
      grid-template-columns: 100px 1fr;
      gap: 10px;
      align-items: center;
      padding: 6px 0;
    }

    .unit-card-field + .unit-card-field {
      border-top: 1px solid rgba(255,255,255,0.05);
    }

    .unit-card-label {
      font-size: 11px;
      font-weight: 700;
      color: #94A3B8;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      line-height: 1.3;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .unit-card-value {
      min-width: 0;
      font-size: 13px;
      font-weight: 600;
      color: #F8FAFC;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .unit-card-name-text {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 700;
    }

    .unit-card-badge {
      display: inline-block;
      justify-self: start;
      background: transparent;
      border: none;
      border-radius: 0;
      padding: 0;
      font-size: 13px;
      font-weight: 700;
      color: #F8FAFC;
      white-space: nowrap;
    }

    .unit-card-dots {
      display: inline-flex;
      gap: 4px;
      align-items: center;
    }

    .unit-card-dot {
      display: inline-block;
      width: 10px;
      height: 10px;
      border-radius: 999px;
      flex-shrink: 0;
    }

    .unit-card-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      border-top: 1px solid rgba(255,255,255,0.05);
      margin-top: 6px;
      padding-top: 10px;
    }

    .unit-card-action {
      flex: 0 0 auto;
      padding: 5px 10px;
      border-radius: 8px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      border: 1px solid;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 3px;
      font-family: inherit;
      white-space: nowrap;
      line-height: 1;
    }

    .unit-card-action.ical {
      background: rgba(99,102,241,0.16);
      border-color: rgba(129,140,248,0.28);
      color: #A5B4FC;
    }
    .unit-card-action.edit {
      background: rgba(148,163,184,0.10);
      border-color: rgba(148,163,184,0.22);
      color: #CBD5E1;
    }
    .unit-card-action.delete {
      background: rgba(244,63,94,0.14);
      border-color: rgba(251,113,133,0.28);
      color: #FB7185;
    }

    /* =========================================
       SEARCH INPUT STYLE
       ========================================= */
    #unitSearchInput::placeholder {
      color: #64748b;
      opacity: 1;
    }
    #unitSearchInput:focus {
      border-color: rgba(99,102,241,0.55) !important;
      box-shadow: 0 0 0 3px rgba(99,102,241,0.15);
    }
    #unitSearchInput::-webkit-search-cancel-button {
      -webkit-appearance: none;
      appearance: none;
      height: 14px;
      width: 14px;
      background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2' stroke-linecap='round'><line x1='18' y1='6' x2='6' y2='18'/><line x1='6' y1='6' x2='18' y2='18'/></svg>");
      cursor: pointer;
    }

    @media (max-width: 768px) {
      main {
        padding-bottom: 70px !important;
      }
      #unitPaginationContainer {
        right: 20px !important;
        bottom: 15px !important;
      }
    }
  `;
  document.head.appendChild(style);
}

const API_HOST = window.location.origin;

function setupOwnerSyncButton() {
  if (!isOwner) return;

  const addButton = document.querySelector('[onclick="openAddUnit()"]');

  if (addButton) {
    addButton.style.display = 'none';
  }

  const header = addButton
    ? addButton.parentElement
    : document.querySelector('h1')?.parentElement?.parentElement;

  if (!header || document.getElementById('ownerSyncAllBtn')) return;

  const button = document.createElement('button');
  button.id = 'ownerSyncAllBtn';
  button.type = 'button';
  button.className =
    'px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-sm transition flex items-center justify-center gap-2';

  button.innerHTML =
    '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">' +
    '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>' +
    '</svg><span>Sync Semua OTA</span>';

  button.addEventListener('click', syncAllOwnerOta);
  header.appendChild(button);
}

// =========================================
// SEARCH BOX (DI-INJECT DI BAWAH TITLE)
// =========================================
function setupUnitSearch() {
  const addButton = document.querySelector('[onclick="openAddUnit()"]');
  if (!addButton) return;

  const container = addButton.parentElement;
  if (!container || document.getElementById('unitSearchInput')) return;

  const title = container.querySelector('h1, h2, h3');

  // Row container: search + tombol (sejajar)
  const row = document.createElement('div');
  row.id = 'unitSearchRow';
  row.style.cssText =
    'display:flex;gap:10px;align-items:center;width:100%;flex-wrap:wrap;';

  // Search wrapper
  const wrapper = document.createElement('div');
  wrapper.style.cssText = 'position:relative;flex:1 1 180px;min-width:0;';
  wrapper.innerHTML =
    '<input id="unitSearchInput" type="search" autocomplete="off" ' +
    'placeholder="Cari unit atau tipe..." ' +
    'style="width:100%;padding:10px 14px 10px 38px;border-radius:12px;' +
    'background:rgba(15,23,42,0.55);border:1px solid rgba(255,255,255,0.14);' +
    'color:#F8FAFC;font-size:13px;font-weight:600;font-family:inherit;' +
    'outline:none;box-sizing:border-box;backdrop-filter:blur(10px);' +
    '-webkit-backdrop-filter:blur(10px);" />' +
    '<svg style="position:absolute;left:12px;top:50%;transform:translateY(-50%);' +
    'width:16px;height:16px;color:#94A3B8;pointer-events:none;" ' +
    'fill="none" stroke="currentColor" viewBox="0 0 24 24">' +
    '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" ' +
    'd="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"></path></svg>';

  row.appendChild(wrapper);

  // Tombol yang mau dipindah: prioritas Sync (owner), fallback Tambah (admin)
  let btnToMove = null;
  const syncBtn = document.getElementById('ownerSyncAllBtn');
  if (syncBtn && syncBtn.parentElement === container) {
    btnToMove = syncBtn;
  } else {
    btnToMove = addButton;
  }

  if (btnToMove) {
    btnToMove.style.flexShrink = '0';
    row.appendChild(btnToMove);
  }

  // Cari node top-level yang berisi title (untuk insert setelahnya)
  let insertAfter = null;
  if (title) {
    let node = title;
    while (node && node.parentElement !== container) {
      node = node.parentElement;
    }
    if (node && node.parentElement === container) {
      insertAfter = node;
    }
  }

  if (insertAfter) {
    container.insertBefore(row, insertAfter.nextSibling);
  } else {
    container.appendChild(row);
  }

  // Header jadi column: title di atas, row (search+tombol) di bawah
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.style.alignItems = 'stretch';
  container.style.justifyContent = 'flex-start';
  container.style.gap = '12px';

  const input = document.getElementById('unitSearchInput');
  input.addEventListener('input', function () {
    unitSearchQuery = input.value;
    unitPage = 1;
    renderTable();
  });
}

async function syncAllOwnerOta() {
  if (!isOwner) return;

  const btn = document.getElementById('ownerSyncAllBtn');
  if (!btn) return;

  const originalHTML = btn.innerHTML;

  btn.disabled = true;
  btn.innerHTML = '<span>⏳ Sedang Sync...</span>';
  btn.classList.add('opacity-60', 'cursor-not-allowed');

  try {
    const response = await apiFetch('/api/sync/owner/all', {
      method: 'POST'
    });

    const results = response.data || [];

    let successCount = 0;
    let failedCount = 0;
    let skippedCount = 0;

    const details = [];

    results.forEach(function (item) {
      const platform = item.platform || 'OTA';
      const unitName =
        item.unitName ||
        (item.unit && item.unit.name) ||
        'Unit tidak diketahui';

      if (item.error) {
        failedCount++;
        details.push(
          '❌ Unit ' + unitName + ' — ' + platform + ': ' + item.error
        );
        return;
      }

      const result = item.result || {};

      if (result.skipped) {
        skippedCount++;
        details.push(
          '⏭️ Unit ' + unitName + ' — ' + platform + ': ' +
          (result.reason || 'Sync dilewati')
        );
      } else if (result.ok === false) {
        failedCount++;
        details.push(
          '❌ Unit ' + unitName + ' — ' + platform + ': ' +
          (result.message || 'Sync gagal')
        );
      } else {
        successCount++;
        details.push(
          '✅ Unit ' + unitName + ' — ' + platform +
          ': ' + (result.inserted || 0) + ' booking baru'
        );
      }
    });

    await loadData();

    let summary =
      'Sync selesai. Berhasil: ' + successCount +
      ' | Gagal: ' + failedCount +
      ' | Dilewati: ' + skippedCount;

    if (results.length === 0) {
      summary = 'Tidak ada sumber iCal aktif untuk disinkronkan.';
    }

    showToast(summary, failedCount > 0 ? 'error' : 'success');

    if (details.length > 0) {
      console.log('Detail hasil Sync Semua OTA:\n' + details.join('\n'));
    }

  } catch (err) {
    console.error('Owner Sync Error:', err);
    showToast('Sync Semua OTA gagal: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
    btn.classList.remove('opacity-60', 'cursor-not-allowed');
  }
}

async function loadData() {
  try {
    console.log('Memuat data unit...');

    const unitsRes = await apiFetch('/api/units');
    const propsRes = await apiFetch('/api/properties');

    allUnits = unitsRes.data || [];
    allProps = propsRes.data || [];

    renderTable();

    const propSelect = document.getElementById('unitPropId');

    if (propSelect) {
      propSelect.innerHTML = '<option value="">Pilih Properti</option>';

      allProps.forEach(function (p) {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.name;
        propSelect.appendChild(opt);
      });

      syncUnitCustomSelectLabels();
    }

  } catch (err) {
    console.error('Error loadData:', err);

    document.getElementById('unitTableBody').innerHTML =
      '<tr><td colspan="4" class="text-center py-8 text-red-500 font-semibold">Gagal memuat data. Cek koneksi atau login ulang.</td></tr>';

    const cardList = document.getElementById('unitCardList');
    if (cardList) {
      cardList.innerHTML =
        '<div class="text-center py-8 text-red-400 font-semibold">Gagal memuat data. Cek koneksi atau login ulang.</div>';
    }
  }
}

function renderTable() {
  const tbody = document.getElementById('unitTableBody');
  const cardList = document.getElementById('unitCardList');
  if (!tbody) return;

  const units = getFilteredUnits();

  if (units.length === 0) {
    const emptyMsg = unitSearchQuery.trim()
      ? 'Tidak ada unit yang cocok dengan pencarian.'
      : 'Belum ada unit.';
    tbody.innerHTML =
      '<tr><td colspan="4" class="text-center py-8 text-gray-400 font-semibold">' + emptyMsg + '</td></tr>';
    if (cardList) {
      cardList.innerHTML =
        '<div class="text-center py-8 text-gray-400 font-semibold">' + emptyMsg + '</div>';
    }
    renderUnitPagination(1);
    return;
  }

  const totalPages = Math.max(1, Math.ceil(units.length / unitPerPage));

  if (unitPage > totalPages) unitPage = totalPages;
  if (unitPage < 1) unitPage = 1;

  const start = (unitPage - 1) * unitPerPage;
  const pageUnits = units.slice(start, start + unitPerPage);

  tbody.innerHTML = pageUnits.map(function (u) {
    const ota = u.otaSources || [];

    const hasAirbnb = ota.find(function (o) {
      return o.platform === 'airbnb';
    });

    const hasBooking = ota.find(function (o) {
      return o.platform === 'booking';
    });

    const hasAgoda = ota.find(function (o) {
      return o.platform === 'agoda';
    });

    const hasTrip = ota.find(function (o) {
      return o.platform === 'trip';
    });

    const dot = function (active, color) {
      return '<span class="inline-block w-3 h-3 rounded-full mr-1 ' +
        (active ? '' : 'opacity-20') +
        '" style="background:' + color + '"></span>';
    };

    let actionButtons = '';

    if (isAdmin) {
      actionButtons =
        '<button onclick="openModal(' + u.id + ')" class="px-2 py-1.5 sm:px-3 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 text-xs font-bold rounded-lg transition flex items-center gap-1" title="Atur iCal">' +
        '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>' +
        '<span class="hidden sm:inline">iCal</span></button>';

      actionButtons +=
        '<button onclick="openEditUnit(' + u.id + ')" class="px-2 py-1.5 sm:px-3 bg-gray-500/10 text-gray-300 hover:bg-gray-500/20 text-xs font-bold rounded-lg transition flex items-center gap-1" title="Edit Unit">' +
        '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>' +
        '<span class="hidden sm:inline">Edit</span></button>' +

        '<button onclick="deleteUnit(' + u.id + ')" class="px-2 py-1.5 sm:px-3 bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-bold rounded-lg transition flex items-center gap-1" title="Hapus Unit">' +
        '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>' +
        '<span class="hidden sm:inline">Hapus</span></button>';
    }

    return '<tr class="hover:bg-gray-50 transition">' +
      '<td class="px-6 py-4 font-extrabold text-gray-900">Unit ' + u.name + '</td>' +
      '<td class="px-6 py-4 text-sm font-semibold text-gray-600">' + u.type + '</td>' +
      '<td class="px-6 py-4"><div class="flex gap-1">' +
      dot(hasAirbnb, '#FF5A5F') +
      dot(hasBooking, '#003580') +
      dot(hasAgoda, '#5B2C87') +
      dot(hasTrip, '#287DFA') +
      '</div></td>' +
      '<td class="px-4 sm:px-6 py-4 text-right">' +
      '<div class="flex justify-end gap-1.5 sm:gap-2">' +
      actionButtons +
      '</div></td></tr>';

  }).join('');

  // === CARD RENDERING (LABELED) — HP 1 KOLOM, PC 4 KOLOM ===
  if (cardList) {
    cardList.innerHTML = pageUnits.map(function (u) {
      const ota = u.otaSources || [];
      const hasAirbnb = ota.find(function (o) { return o.platform === 'airbnb'; });
      const hasBooking = ota.find(function (o) { return o.platform === 'booking'; });
      const hasAgoda = ota.find(function (o) { return o.platform === 'agoda'; });
      const hasTrip = ota.find(function (o) { return o.platform === 'trip'; });

      const dotStyle = function (active, color) {
        return '<span class="unit-card-dot" style="background:' + color + ';' + (active ? '' : 'opacity:0.2;') + '"></span>';
      };

      let cardActions = '';
      if (isAdmin) {
        cardActions =
          '<button onclick="openModal(' + u.id + ')" class="unit-card-action ical">' +
            '<svg style="width:14px;height:14px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>' +
            '<span>iCal</span>' +
          '</button>';
        cardActions +=
          '<button onclick="openEditUnit(' + u.id + ')" class="unit-card-action edit">' +
            '<svg style="width:14px;height:14px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>' +
            '<span>Edit</span>' +
          '</button>';
        cardActions +=
          '<button onclick="deleteUnit(' + u.id + ')" class="unit-card-action delete">' +
            '<svg style="width:14px;height:14px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>' +
            '<span>Hapus</span>' +
          '</button>';
      }

      return '<div class="unit-card">' +
        '<div class="unit-card-field">' +
          '<span class="unit-card-label">Nama Unit</span>' +
          '<span class="unit-card-value">' +
            '<span class="unit-card-name-text">Unit ' + u.name + '</span>' +
          '</span>' +
        '</div>' +

        '<div class="unit-card-field">' +
          '<span class="unit-card-label">Tipe</span>' +
          '<span class="unit-card-badge">' + (u.type || '-') + '</span>' +
        '</div>' +
        '<div class="unit-card-field">' +
          '<span class="unit-card-label">Status OTA</span>' +
          '<span class="unit-card-value">' +
            '<span class="unit-card-dots">' +
              dotStyle(hasAirbnb, '#FF5A5F') +
              dotStyle(hasBooking, '#003580') +
              dotStyle(hasAgoda, '#5B2C87') +
              dotStyle(hasTrip, '#287DFA') +
            '</span>' +
          '</span>' +
        '</div>' +
        (cardActions ? '<div class="unit-card-actions">' + cardActions + '</div>' : '') +
      '</div>';
    }).join('');
  }
  // === END CARD RENDERING ===

  renderUnitPagination(totalPages);
}

function renderUnitPagination(totalPages) {
  const mainEl = document.querySelector('main') || document.body;
  let container = document.getElementById('unitPaginationContainer');

  if (!container) {
    container = document.createElement('div');
    container.id = 'unitPaginationContainer';
    mainEl.appendChild(container);
  } else if (container.parentNode !== mainEl) {
    mainEl.appendChild(container);
  }

  const pages = Math.max(1, Number(totalPages) || 1);
  let html = '';

  const btnBase =
    'background:transparent; border:none; font-family:inherit; font-size:12px; ' +
    'line-height:1; padding:4px 6px; cursor:pointer;';

  // PREV
  const prevDisabled = unitPage <= 1;
  html += '<button type="button" onclick="changeUnitPage(' + (unitPage - 1) + ')" ' +
    (prevDisabled ? 'disabled' : '') +
    ' style="' + btnBase +
    'color:' + (prevDisabled ? '#64748b' : '#94a3b8') + '; ' +
    'opacity:' + (prevDisabled ? '0.4' : '1') + '; ' +
    'cursor:' + (prevDisabled ? 'not-allowed' : 'pointer') + ';">Prev</button>';

  // NOMOR HALAMAN (maks 3)
  const maxVisible = 3;
  let startPage = Math.max(1, unitPage - 1);
  let endPage = Math.min(pages, startPage + maxVisible - 1);

  if (endPage - startPage + 1 < maxVisible) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  for (let i = startPage; i <= endPage; i++) {
    const isActive = unitPage === i;
    html += '<button type="button" onclick="changeUnitPage(' + i + ')" ' +
      'style="' + btnBase +
      'min-width:22px; text-align:center; ' +
      'color:' + (isActive ? '#60a5fa' : '#94a3b8') + '; ' +
      'font-weight:' + (isActive ? '700' : '600') + ';">' + i + '</button>';
  }

  // NEXT
  const nextDisabled = unitPage >= pages;
  html += '<button type="button" onclick="changeUnitPage(' + (unitPage + 1) + ')" ' +
    (nextDisabled ? 'disabled' : '') +
    ' style="' + btnBase +
    'color:' + (nextDisabled ? '#64748b' : '#94a3b8') + '; ' +
    'opacity:' + (nextDisabled ? '0.4' : '1') + '; ' +
    'cursor:' + (nextDisabled ? 'not-allowed' : 'pointer') + ';">Next</button>';

  container.innerHTML = html;
}

window.changeUnitPage = function (page) {
  unitPage = page;
  renderTable();
};

// =========================================
// DELETE UNIT (pakai konfirmasi custom)
// =========================================
window.deleteUnit = async function (id) {
  if (!isAdmin) return;

  const target = allUnits.find(function (x) {
    return Number(x.id) === Number(id);
  });

  const nameLabel = target && target.name ? ' (' + target.name + ')' : '';

  const ok = await customConfirm(
    'Yakin ingin menghapus unit' + nameLabel + ' secara permanen? Tindakan ini tidak bisa dibatalkan.',
    {
      title: 'Hapus Unit',
      confirmText: 'Ya, Hapus',
      cancelText: 'Batal',
      confirmColor: '#ef4444'
    }
  );

  if (!ok) return;

  try {
    await apiFetch('/api/units/' + id, {
      method: 'DELETE'
    });

    loadData();
    showToast('Unit berhasil dihapus.', 'success');

  } catch (err) {
    showToast('Gagal hapus unit: ' + err.message, 'error');
  }
};

window.openAddUnit = function () {
  if (!isAdmin) return;

  clearUnitModalPlaceholders();
  closeAllUnitCustomSelects();

  document.getElementById('formAddUnit').reset();
  document.getElementById('editUnitId').value = '';
  document.getElementById('unitModalTitle').textContent = 'Tambah Unit Baru';
  syncUnitCustomSelectLabels();

  document.getElementById('modalAddUnit').classList.remove('hidden');
  document.getElementById('modalAddUnit').classList.add('flex');
};

window.openEditUnit = function (id) {
  if (!isAdmin) return;

  clearUnitModalPlaceholders();
  closeAllUnitCustomSelects();

  const u = allUnits.find(function (x) {
    return x.id === id;
  });

  if (!u) return;

  document.getElementById('formAddUnit').reset();
  document.getElementById('editUnitId').value = u.id;
  document.getElementById('unitPropId').value = u.propertyId;
  document.getElementById('unitName').value = u.name;
  document.getElementById('unitType').value = u.type;
  document.getElementById('unitRoomCount').value = u.roomCount;
  document.getElementById('unitModalTitle').textContent = 'Edit Unit ' + u.name;
  syncUnitCustomSelectLabels();

  document.getElementById('modalAddUnit').classList.remove('hidden');
  document.getElementById('modalAddUnit').classList.add('flex');
};

window.closeAddUnit = function () {
  closeAllUnitCustomSelects();
  document.getElementById('modalAddUnit').classList.add('hidden');
  document.getElementById('modalAddUnit').classList.remove('flex');
};

document.getElementById('formAddUnit').addEventListener('submit', async function (e) {
  e.preventDefault();

  if (!isAdmin) return;

  const btn = this.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  const editId = document.getElementById('editUnitId').value;

  const body = {
    propertyId: Number(document.getElementById('unitPropId').value),
    name: document.getElementById('unitName').value,
    type: document.getElementById('unitType').value,
    roomCount: Number(document.getElementById('unitRoomCount').value),
    basePrice: 0
  };

  try {
    if (editId) {
      await apiFetch('/api/units/' + editId, {
        method: 'PATCH',
        body: JSON.stringify(body)
      });
    } else {
      await apiFetch('/api/units', {
        method: 'POST',
        body: JSON.stringify(body)
      });
    }

    closeAddUnit();
    loadData();

  } catch (err) {
    showToast('Gagal simpan: ' + err.message, 'error');

  } finally {
    btn.disabled = false;
    btn.textContent = 'Simpan';
  }
});

window.openModal = function (unitId) {
  if (!isAdmin) return;

  const u = allUnits.find(function (x) {
    return x.id === unitId;
  });

  if (!u) return;

  currentUnit = u;

  document.getElementById('icalUnitId').value = unitId;
  document.getElementById('modalTitle').textContent =
    'Atur iCal — Unit ' + u.name;

  const ota = u.otaSources || [];
  const platforms = ['Airbnb', 'Booking', 'Agoda', 'Trip'];

  platforms.forEach(function (p) {
    const urlEl = document.getElementById('url' + p);
    const expEl = document.getElementById('export' + p);
    const statusEl = document.getElementById('status' + p);

    if (urlEl) urlEl.value = '';
    if (expEl) expEl.value = '';
    if (statusEl) statusEl.textContent = '';
  });

  ota.forEach(function (o) {
    const exportUrl = API_HOST + '/ical/' + o.exportToken + '.ics';
    const key = o.platform.charAt(0).toUpperCase() + o.platform.slice(1);

    const urlEl = document.getElementById('url' + key);
    const expEl = document.getElementById('export' + key);
    const statusEl = document.getElementById('status' + key);

    if (urlEl) urlEl.value = o.importUrl || '';
    if (expEl) expEl.value = exportUrl;

    if (statusEl) {
      if (o.lastSyncStatus === 'ok') {
        statusEl.textContent = '✅ OK';
        statusEl.className = 'text-xs text-green-600 font-bold';
      } else if (o.lastSyncStatus === 'failed') {
        statusEl.textContent = '⚠️ Gagal';
        statusEl.className = 'text-xs text-red-600 font-bold';
      } else {
        statusEl.textContent = '— Belum sync';
        statusEl.className = 'text-xs text-gray-500 font-bold';
      }
    }
  });

  document.getElementById('modalIcal').classList.remove('hidden');
  document.getElementById('modalIcal').classList.add('flex');
};

window.closeModal = function () {
  document.getElementById('modalIcal').classList.add('hidden');
  document.getElementById('modalIcal').classList.remove('flex');
  currentUnit = null;
};

window.copyToClipboard = function (inputId) {
  const input = document.getElementById(inputId);

  if (!input || !input.value) {
    return showToast('URL belum tersedia.', 'error');
  }

  input.select();
  document.execCommand('copy');
  showToast('URL Export berhasil dicopy!', 'success');
};

window.syncOta = async function (platform, btnEl) {
  if (isOwner) {
    showToast('Gunakan tombol Sync Semua OTA untuk sinkronisasi.', 'error');
    return;
  }

  if (!isAdmin) return;
  if (!currentUnit) return;

  const otaSource = (currentUnit.otaSources || []).find(function (o) {
    return o.platform === platform;
  });

  if (!otaSource) {
    showToast('URL ' + platform + ' belum disimpan. Klik Simpan dulu.', 'error');
    return;
  }

  if (!otaSource.importUrl) {
    showToast('URL Import ' + platform + ' kosong. Isi URL dulu.', 'error');
    return;
  }

  const originalText = btnEl.textContent;
  btnEl.disabled = true;
  btnEl.textContent = '⏳ Sync...';

  try {
    const res = await apiFetch('/api/sync/ota/' + otaSource.id, {
      method: 'POST'
    });

    const data = res.data;

    if (data.skipped === true || data.reason) {
      showToast(
        platform + ' sync di-skip: ' +
        (data.reason || 'tidak bisa sync'),
        'error'
      );
    } else {
      showToast(
        platform + ' sync berhasil!\n' +
        'Event dibaca: ' + data.total +
        ' | Baru: ' + data.inserted +
        ' | Skip: ' + data.skipped,
        'success'
      );
    }

    await loadData();

    const unitIdNow = Number(
      document.getElementById('icalUnitId').value
    );

    if (unitIdNow) openModal(unitIdNow);

  } catch (err) {
    showToast('Sync ' + platform + ' gagal: ' + err.message, 'error');

  } finally {
    btnEl.disabled = false;
    btnEl.textContent = originalText;
  }
};

document.getElementById('formIcal').addEventListener('submit', async function (e) {
  e.preventDefault();

  if (!isAdmin) {
    showToast('Hanya Admin yang dapat mengatur URL iCal.', 'error');
    return;
  }

  const unitId = document.getElementById('icalUnitId').value;
  const u = allUnits.find(function (x) {
    return x.id === Number(unitId);
  });

  if (!u) return;

  const btn = this.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Menyimpan & Sync...';

  const platforms = [
    { name: 'airbnb', url: document.getElementById('urlAirbnb').value },
    { name: 'booking', url: document.getElementById('urlBooking').value },
    { name: 'agoda', url: document.getElementById('urlAgoda').value },
    { name: 'trip', url: document.getElementById('urlTrip').value }
  ];

  let savedCount = 0;
  const syncedInfo = [];

  try {
    for (const p of platforms) {
      const existing = (u.otaSources || []).find(function (o) {
        return o.platform === p.name;
      });

      if (p.url && !existing) {
        const res = await apiFetch(
          '/api/units/' + unitId + '/ota-sources',
          {
            method: 'POST',
            body: JSON.stringify({
              platform: p.name,
              importUrl: p.url
            })
          }
        );

        savedCount++;

        if (res.data && res.data.syncResult) {
          syncedInfo.push(
            p.name + ': ' + res.data.syncResult.inserted + ' booking baru'
          );
        }

      } else if (p.url && existing && existing.importUrl !== p.url) {
        const res = await apiFetch(
          '/api/units/' + unitId + '/ota-sources/' + existing.id,
          {
            method: 'PATCH',
            body: JSON.stringify({
              importUrl: p.url
            })
          }
        );

        savedCount++;

        if (res.data && res.data.syncResult) {
          syncedInfo.push(
            p.name + ': ' + res.data.syncResult.inserted + ' booking baru'
          );
        }
      }
    }

    let msg = 'Pengaturan disimpan.';

    if (savedCount > 0) {
      msg += ' Auto-sync berjalan.';
    }

    showToast(msg, 'success');

    closeModal();
    await loadData();

  } catch (err) {
    showToast('Gagal simpan: ' + err.message, 'error');

  } finally {
    btn.disabled = false;
    btn.textContent = 'Simpan Perubahan';
  }
});

document.addEventListener('DOMContentLoaded', function () {
  enhanceUnitSelectNative('unitPropId');
  setupOwnerSyncButton();
  setupUnitSearch();
  loadData();
});