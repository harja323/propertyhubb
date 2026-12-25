if (!requireAuth()) throw new Error('Not logged in');

const user = getUser();
const isOwner = user && user.role === 'owner';

if (!isOwner) {
  const root = document.getElementById('ownerUnitsPageRoot');
  if (root) {
    root.innerHTML =
      '<div style="text-align:center; padding:40px 16px; color:#fb7185; font-weight:600; background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.10); border-radius:18px;">Halaman ini hanya untuk Owner.</div>';
  }
  setTimeout(function () { window.location.href = '/'; }, 1500);
}

function getPropertyIdFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const pid = params.get('propertyId');
    return pid ? String(pid).trim() : null;
  } catch (e) {
    return null;
  }
}

let targetPropertyId = getPropertyIdFromUrl();
let allProps = [];
let allUnits = [];
let targetProperty = null;
let page = 1;
let perPage = 12;
let dropdownOpen = false;

function updatePerPage() {
  perPage = window.innerWidth <= 768 ? 5 : 12;
}

function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/[&<>'"]/g, function (tag) {
    return ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag]);
  });
}

function injectStyles() {
  if (document.getElementById('owner-units-page-css')) return;
  const st = document.createElement('style');
  st.id = 'owner-units-page-css';
  st.innerHTML = `
    ::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
    * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
    html, body {
      overflow-x: hidden !important;
      background-color: #030A18 !important;
    }

    main {
      position: relative !important;
      min-height: calc(100vh - 73px) !important;
      min-height: calc(100dvh - 73px) !important;
      padding-bottom: 88px !important;
    }

    /* HEADER */
    .ou-header {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 20px;
    }
    .ou-header-icon {
      width: 54px;
      height: 54px;
      border-radius: 14px;
      background: rgba(255,255,255,0.06);
      border: 1px solid rgba(255,255,255,0.12);
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.12);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      color: #67E8F9;
    }
    .ou-header-icon svg { width: 26px; height: 26px; }
    .ou-title {
      font-size: 28px;
      line-height: 1.15;
      font-weight: 800;
      color: #FFFFFF;
      letter-spacing: -0.02em;
      margin: 0;
    }

    /* PILIH PROPERTI */
    .ou-selector-wrap { margin-bottom: 20px; max-width: 360px; width: 100%; }
    @media (max-width: 768px) { .ou-selector-wrap { max-width: 100%; } }
    .ou-selector-label {
      font-size: 11px;
      font-weight: 800;
      color: #CBD5E1;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      margin-bottom: 8px;
    }
    .ou-select-btn {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 11px 16px;
      border-radius: 9999px;
      background: rgba(255,255,255,0.05);
      border: 1px solid rgba(255,255,255,0.14);
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.10);
      color: #F8FAFC;
      font-size: 13px;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
      text-align: left;
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
    }
    .ou-select-btn:focus { outline: none; border-color: rgba(103,232,249,0.45); }
    .ou-select-left {
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
      flex: 1;
    }
    .ou-select-left svg { width: 16px; height: 16px; color: #94A3B8; flex-shrink: 0; }
    .ou-select-text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .ou-select-arrow {
      width: 14px;
      height: 14px;
      color: #CBD5E1;
      flex-shrink: 0;
      transition: transform 0.2s;
    }
    .ou-select-btn.open .ou-select-arrow { transform: rotate(180deg); }

    /* DROPDOWN LIST */
    #ouDropdownMenu {
      display: none;
      position: fixed;
      z-index: 9999;
      background: rgba(15, 23, 42, 0.96);
      border: 1px solid rgba(255,255,255,0.14);
      border-radius: 14px;
      padding: 6px;
      box-shadow:
        inset 0 1px 0 rgba(255,255,255,0.12),
        0 20px 50px rgba(0,0,0,0.75);
      backdrop-filter: blur(24px) saturate(180%);
      -webkit-backdrop-filter: blur(24px) saturate(180%);
      max-height: 260px;
      overflow-y: auto;
      flex-direction: column;
      gap: 4px;
      box-sizing: border-box;
    }
    #ouDropdownMenu.open { display: flex; }
    .ou-drop-item {
      width: 100%;
      text-align: left;
      padding: 10px 12px;
      border-radius: 9px;
      border: 1px solid transparent;
      background: transparent;
      color: #E2E8F0;
      font-size: 13px;
      font-weight: 600;
      font-family: inherit;
      cursor: pointer;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ou-drop-item:hover { background: rgba(255,255,255,0.06); }
    .ou-drop-item.selected {
      background: rgba(255,255,255,0.10);
      border-color: rgba(255,255,255,0.14);
      color: #FFFFFF;
      font-weight: 700;
    }

    /* GRID */
    #ownerUnitList {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 14px;
      align-items: stretch;
    }
    @media (max-width: 1150px) {
      #ownerUnitList { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 640px) {
      #ownerUnitList { grid-template-columns: 1fr; gap: 12px; }
    }

    /* CARD */
    .owner-unit-card {
      position: relative;
      box-sizing: border-box;
      border-radius: 18px;
      padding: 16px;
      background: linear-gradient(
        160deg,
        rgba(255,255,255,0.07) 0%,
        rgba(255,255,255,0.025) 55%,
        rgba(255,255,255,0.05) 100%
      );
      border: 1px solid rgba(255,255,255,0.11);
      box-shadow:
        inset 0 1px 0 rgba(255,255,255,0.12),
        0 12px 30px rgba(0,0,0,0.45);
      backdrop-filter: blur(28px) saturate(170%);
      -webkit-backdrop-filter: blur(28px) saturate(170%);
      transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
      overflow: hidden;
    }
    @media (hover: hover) {
      .owner-unit-card:hover {
        transform: translateY(-2px);
        border-color: rgba(255,255,255,0.20);
        box-shadow:
          inset 0 1px 0 rgba(255,255,255,0.16),
          0 16px 36px rgba(0,0,0,0.55);
      }
    }

    .ou-card-top {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }
    .ou-card-icon {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: rgba(255,255,255,0.06);
      border: 1px solid rgba(255,255,255,0.12);
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.10);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      color: #67E8F9;
    }
    .ou-card-icon svg { width: 22px; height: 22px; }
    .ou-card-vline {
      width: 1px;
      height: 36px;
      background: rgba(255,255,255,0.10);
      flex-shrink: 0;
    }
    .ou-card-title-col {
      min-width: 0;
      flex: 1;
    }
    .ou-card-label {
      font-size: 10px;
      font-weight: 700;
      color: #94A3B8;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      line-height: 1.3;
      margin-bottom: 2px;
    }
    .ou-card-unit-name {
      font-size: 17px;
      font-weight: 800;
      color: #F8FAFC;
      line-height: 1.25;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .ou-card-divider {
      height: 1px;
      background: rgba(255,255,255,0.08);
      margin: 14px 0 12px;
    }

    .ou-card-bottom {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      align-items: start;
    }
    .ou-bottom-col { min-width: 0; }
    .ou-bottom-col.right {
      padding-left: 12px;
      border-left: 1px solid rgba(255,255,255,0.08);
    }
    .ou-bottom-label {
      display: flex;
      align-items: center;
      gap: 5px;
      font-size: 10px;
      font-weight: 700;
      color: #94A3B8;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      line-height: 1.3;
      margin-bottom: 5px;
    }
    .ou-bottom-label svg { width: 13px; height: 13px; color: #94A3B8; flex-shrink: 0; }
    .ou-bottom-value {
      font-size: 14px;
      font-weight: 700;
      color: #F8FAFC;
      line-height: 1.3;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .ou-dots-row {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      height: 20px;
    }
    .owner-unit-dot {
      display: inline-block;
      width: 10px;
      height: 10px;
      border-radius: 999px;
      flex-shrink: 0;
    }

    /* PAGINATION */
    #ownerUnitPagination {
      position: absolute !important;
      bottom: 16px !important;
      right: 40px !important;
      display: flex !important;
      justify-content: flex-end !important;
      align-items: center !important;
      gap: 6px !important;
      margin: 0 !important;
      padding: 0 !important;
      z-index: 50 !important;
      background: transparent !important;
      border: none !important;
      box-shadow: none !important;
    }
    #ownerUnitPagination button {
      background: transparent !important;
      border: none !important;
      font-family: inherit !important;
      font-size: 12px !important;
      line-height: 1 !important;
      padding: 5px 7px !important;
      cursor: pointer !important;
    }
    @media (max-width: 768px) {
      main { padding-bottom: 72px !important; }
      #ownerUnitPagination { right: 18px !important; bottom: 14px !important; }
      .ou-header-icon { width: 46px; height: 46px; border-radius: 12px; }
      .ou-header-icon svg { width: 22px; height: 22px; }
      .ou-title { font-size: 22px; }
    }
  `;
  document.head.appendChild(st);
}

function renderShell() {
  const root = document.getElementById('ownerUnitsPageRoot');
  if (!root) return;

  const propFull = targetProperty
    ? ((targetProperty.name || '-') + (targetProperty.address ? ' — ' + targetProperty.address : ''))
    : 'Pilih Properti';

  root.innerHTML = `
    <div class="ou-header">
      <div class="ou-header-icon">
        <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
        </svg>
      </div>
      <div style="min-width:0;">
        <h1 class="ou-title">Daftar Unit</h1>
      </div>
    </div>

    <div class="ou-selector-wrap">
      <div class="ou-selector-label">Pilih Properti</div>
      <button type="button" id="ouSelectBtn" class="ou-select-btn">
        <span class="ou-select-left">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
          </svg>
          <span class="ou-select-text" id="ouSelectText">${escapeHTML(propFull)}</span>
        </span>
        <svg class="ou-select-arrow" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="4,7 20,7 12,19"/>
        </svg>
      </button>
    </div>

    <div id="ownerUnitList"></div>

    <div id="ouDropdownMenu" role="listbox"></div>
  `;

  renderPropertyDropdown();
  renderUnitList();
}

function renderPropertyDropdown() {
  const menu = document.getElementById('ouDropdownMenu');
  const btn = document.getElementById('ouSelectBtn');
  const textEl = document.getElementById('ouSelectText');
  if (!menu || !btn || !textEl) return;

  if (targetProperty) {
    textEl.textContent = (targetProperty.name || '-') +
      (targetProperty.address ? ' — ' + targetProperty.address : '');
  }

  menu.innerHTML = '';

  allProps.forEach(function (p) {
    const isSel = targetProperty && String(p.id) === String(targetProperty.id);
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'ou-drop-item' + (isSel ? ' selected' : '');
    item.textContent = (isSel ? '▸ ' : '') + (p.name || '-') +
      (p.address ? ' — ' + p.address : '');

    item.addEventListener('click', function (e) {
      e.stopPropagation();
      selectProperty(p.id);
    });

    menu.appendChild(item);
  });

  btn.onclick = function (e) {
    e.stopPropagation();

    if (dropdownOpen) {
      closePropertyDropdown();
      return;
    }

    dropdownOpen = true;
    btn.classList.add('open');

    const rect = btn.getBoundingClientRect();
    const width = Math.min(rect.width, window.innerWidth - 24);

    menu.style.width = width + 'px';
    menu.style.left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)) + 'px';

    const estH = Math.min(260, 16 + allProps.length * 44);
    let top = rect.bottom + 8;
    if (top + estH > window.innerHeight - 12) {
      top = Math.max(12, rect.top - estH - 8);
    }
    menu.style.top = top + 'px';

    menu.classList.add('open');
  };
}

function closePropertyDropdown() {
  dropdownOpen = false;
  const menu = document.getElementById('ouDropdownMenu');
  const btn = document.getElementById('ouSelectBtn');
  if (menu) menu.classList.remove('open');
  if (btn) btn.classList.remove('open');
}

function selectProperty(newId) {
  closePropertyDropdown();

  targetPropertyId = String(newId);
  targetProperty = allProps.find(function (p) {
    return String(p.id) === String(newId);
  }) || null;

  page = 1;

  try {
    const url = new URL(window.location.href);
    url.searchParams.set('propertyId', targetPropertyId);
    window.history.replaceState(null, '', url.toString());
  } catch (e) {}

  renderShell();
}

function getTargetUnits() {
  if (!targetProperty) return [];

  const propUnits = Array.isArray(targetProperty.units) ? targetProperty.units : [];

  if (propUnits.length > 0) {
    return propUnits.map(function (pu) {
      const full = allUnits.find(function (u) {
        return String(u.id) === String(pu.id);
      });

      return full || {
        id: pu.id,
        name: pu.name || '-',
        type: pu.type || '-',
        propertyId: targetProperty.id,
        otaSources: []
      };
    });
  }

  return allUnits.filter(function (u) {
    return String(u.propertyId) === String(targetProperty.id);
  });
}

function renderUnitList() {
  const listEl = document.getElementById('ownerUnitList');
  if (!listEl) return;

  if (!targetProperty) {
    listEl.innerHTML =
      '<div style="grid-column: 1 / -1; text-align:center; padding:40px 16px; color:#fb7185; font-weight:600; background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.10); border-radius:18px;">Anda tidak memiliki akses ke properti ini.</div>';
    renderPagination(1);
    return;
  }

  const units = getTargetUnits();

  if (units.length === 0) {
    listEl.innerHTML =
      '<div style="grid-column: 1 / -1; text-align:center; padding:40px 16px; color:#94a3b8; font-weight:600; background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.10); border-radius:18px;">Belum ada unit pada properti ini.</div>';
    renderPagination(1);
    return;
  }

  const totalPages = Math.max(1, Math.ceil(units.length / perPage));
  if (page > totalPages) page = totalPages;
  if (page < 1) page = 1;

  const start = (page - 1) * perPage;
  const pageUnits = units.slice(start, start + perPage);

  listEl.innerHTML = pageUnits.map(function (u) {
    const ota = u.otaSources || [];

    const hasAirbnb = ota.find(function (o) { return o.platform === 'airbnb'; });
    const hasBooking = ota.find(function (o) { return o.platform === 'booking'; });
    const hasAgoda = ota.find(function (o) { return o.platform === 'agoda'; });
    const hasTrip = ota.find(function (o) { return o.platform === 'trip'; });

    const dotStyle = function (active, color) {
      return '<span class="owner-unit-dot" style="background:' + color + ';' +
        (active ? 'opacity:1;' : 'opacity:0.22;') + '"></span>';
    };

    const safeName = escapeHTML(u.name || '-');
    const safeType = escapeHTML(u.type || '-');

    return `
      <div class="owner-unit-card">
        <div class="ou-card-top">
          <div class="ou-card-icon">
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
            </svg>
          </div>
          <div class="ou-card-vline"></div>
          <div class="ou-card-title-col">
            <div class="ou-card-label">Nama Unit</div>
            <div class="ou-card-unit-name" title="Unit : ${safeName}">Unit : ${safeName}</div>
          </div>
        </div>

        <div class="ou-card-divider"></div>

        <div class="ou-card-bottom">
          <div class="ou-bottom-col">
            <div class="ou-bottom-label">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
              </svg>
              <span>Tipe</span>
            </div>
            <div class="ou-bottom-value" title="${safeType}">${safeType}</div>
          </div>

          <div class="ou-bottom-col right">
            <div class="ou-bottom-label">
              <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 20V10m6 10V4m6 16v-7m4 7H2"/>
              </svg>
              <span>Status OTA</span>
            </div>
            <div class="ou-dots-row">
              ${dotStyle(hasAirbnb, '#FF5A5F')}
              ${dotStyle(hasBooking, '#2F80ED')}
              ${dotStyle(hasAgoda, '#8B5CF6')}
              ${dotStyle(hasTrip, '#38BDF8')}
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');

  renderPagination(totalPages);
}

function renderPagination(totalPages) {
  const mainEl = document.querySelector('main') || document.body;
  let container = document.getElementById('ownerUnitPagination');

  if (!container) {
    container = document.createElement('div');
    container.id = 'ownerUnitPagination';
    mainEl.appendChild(container);
  } else if (container.parentNode !== mainEl) {
    mainEl.appendChild(container);
  }

  const pages = Math.max(1, Number(totalPages) || 1);
  let html = '';

  const btnBase =
    'background:transparent; border:none; font-family:inherit; font-size:12px; ' +
    'line-height:1; padding:4px 6px; cursor:pointer;';

  const prevDisabled = page <= 1;
  html += '<button type="button" onclick="changeOwnerUnitPage(' + (page - 1) + ')" ' +
    (prevDisabled ? 'disabled' : '') +
    ' style="' + btnBase +
    'color:' + (prevDisabled ? '#64748b' : '#94a3b8') + '; ' +
    'opacity:' + (prevDisabled ? '0.4' : '1') + '; ' +
    'cursor:' + (prevDisabled ? 'not-allowed' : 'pointer') + ';">Prev</button>';

  const maxVisible = 3;
  let startPage = Math.max(1, page - 1);
  let endPage = Math.min(pages, startPage + maxVisible - 1);

  if (endPage - startPage + 1 < maxVisible) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  for (let i = startPage; i <= endPage; i++) {
    const isActive = page === i;
    html += '<button type="button" onclick="changeOwnerUnitPage(' + i + ')" ' +
      'style="' + btnBase +
      'min-width:22px; text-align:center; ' +
      'color:' + (isActive ? '#67E8F9' : '#94a3b8') + '; ' +
      'font-weight:' + (isActive ? '800' : '600') + ';">' + i + '</button>';
  }

  const nextDisabled = page >= pages;
  html += '<button type="button" onclick="changeOwnerUnitPage(' + (page + 1) + ')" ' +
    (nextDisabled ? 'disabled' : '') +
    ' style="' + btnBase +
    'color:' + (nextDisabled ? '#64748b' : '#94a3b8') + '; ' +
    'opacity:' + (nextDisabled ? '0.4' : '1') + '; ' +
    'cursor:' + (nextDisabled ? 'not-allowed' : 'pointer') + ';">Next</button>';

  container.innerHTML = html;
}

window.changeOwnerUnitPage = function (p) {
  page = p;
  renderUnitList();
};

async function loadOwnerUnitsPage() {
  const root = document.getElementById('ownerUnitsPageRoot');
  if (!root || !isOwner) return;

  try {
    const propsRes = await apiFetch('/api/properties');
    allProps = propsRes.data || [];

    if (!allProps.length) {
      root.innerHTML =
        '<div style="text-align:center; padding:40px 16px; color:#94a3b8; font-weight:600; background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.10); border-radius:18px;">Anda belum memiliki properti.</div>';
      return;
    }

    if (targetPropertyId) {
      targetProperty = allProps.find(function (p) {
        return String(p.id) === String(targetPropertyId);
      }) || null;
    } else {
      targetProperty = allProps[0];
      targetPropertyId = String(targetProperty.id);
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('propertyId', targetPropertyId);
        window.history.replaceState(null, '', url.toString());
      } catch (e) {}
    }

    const unitsRes = await apiFetch('/api/units');
    allUnits = unitsRes.data || [];

    renderShell();

  } catch (err) {
    console.error('Gagal memuat daftar unit:', err);
    root.innerHTML =
      '<div style="text-align:center; padding:40px 16px; color:#fda4af; font-weight:600; background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.10); border-radius:18px;">Gagal memuat data unit.</div>';
  }
}

document.addEventListener('click', function (e) {
  if (!dropdownOpen) return;
  const menu = document.getElementById('ouDropdownMenu');
  const btn = document.getElementById('ouSelectBtn');
  if (menu && btn && !menu.contains(e.target) && !btn.contains(e.target)) {
    closePropertyDropdown();
  }
});

window.addEventListener('resize', function () {
  closePropertyDropdown();
  const oldPerPage = perPage;
  updatePerPage();
  if (oldPerPage !== perPage) {
    page = 1;
    renderUnitList();
  }
});

injectStyles();
updatePerPage();
loadOwnerUnitsPage();