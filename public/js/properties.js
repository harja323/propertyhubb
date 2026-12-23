if (!requireAuth()) throw new Error('Not logged in');
const currentUser = getUser();

if (currentUser && currentUser.role !== 'admin') {
  const addBtn = document.getElementById('btnAddProperty');
  if (addBtn) addBtn.style.display = 'none';
}

let allProps = [];
let isDeletingProperty = false;

// --- VARIABEL PAGINATION ---
let currentPage = 1;
let itemsPerPage = 12;

function updateItemsPerPage() {
  if (window.innerWidth <= 768) {
    itemsPerPage = 5;
  } else {
    itemsPerPage = 12;
  }
}
updateItemsPerPage();

window.addEventListener('resize', function () {
  const oldItemsPerPage = itemsPerPage;
  updateItemsPerPage();

  if (oldItemsPerPage !== itemsPerPage) {
    currentPage = 1;
    renderGrid();
  }
});
// ----------------------------------------

// --- VARIABEL FILTER ---
let searchQuery = '';
let filterOwner = '';
// ----------------------------------------

// Fungsi keamanan: Mencegah XSS
function escapeHTML(str) {
  if (str === null || str === undefined) return '';

  return String(str).replace(/[&<>'"]/g,
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag])
  );
}

// =====================================================
// CUSTOM CONFIRM MODAL (SERAGAM DGN UNITS/USERS)
// =====================================================
function customConfirm(message, options = {}) {
  return new Promise(function (resolve) {
    const title = options.title || 'Konfirmasi';
    const confirmText = options.confirmText || 'Ya, Hapus';
    const cancelText = options.cancelText || 'Batal';
    const confirmColor = options.confirmColor || '#ef4444';

    // Pastikan animasi ada
    if (!document.getElementById('confirm-anim-css')) {
      const st = document.createElement('style');
      st.id = 'confirm-anim-css';
      st.textContent = `
        @keyframes confirmFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes confirmPopIn {
          from { opacity: 0; transform: translateY(8px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `;
      document.head.appendChild(st);
    }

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

// =====================================================
// VALIDASI REAL-TIME: TOMBOL SIMPAN DISABLED SAAT ERROR
// =====================================================
function getCustomFormErrors() {
  const unitRows = document.querySelectorAll('.unit-row');
  const unitNames = [];
  const emptyRowNumbers = [];

  unitRows.forEach(function (row, idx) {
    const nameEl = row.querySelector('.unit-name-input');
    const name = (nameEl ? nameEl.value : '').trim();

    if (name === '') {
      emptyRowNumbers.push(idx + 1);
    } else {
      unitNames.push(name.toLowerCase().replace(/\s+/g, ' '));
    }
  });

  const errors = [];

  if (emptyRowNumbers.length > 0) {
    const info = emptyRowNumbers.length === 1
      ? 'Unit baris ke-' + emptyRowNumbers[0]
      : 'Unit baris ke-' + emptyRowNumbers.join(', ');
    errors.push(info + ' belum diberi nama');
  }

  const hasDup = new Set(unitNames).size !== unitNames.length;
  if (hasDup) {
    errors.push('Ada nama unit yang sama');
  }

  return errors;
}

function updateSaveBtnState() {
  const btn = document.querySelector('#formProp button[type="submit"]');
  if (!btn) return;

  // Jangan ganggu saat request sedang berjalan
  if (btn.dataset.saving === '1') return;

  const errors = getCustomFormErrors();

  if (errors.length > 0) {
    btn.disabled = true;
    btn.style.opacity = '0.5';
    btn.style.cursor = 'not-allowed';
    btn.title = errors.join(' • ');
  } else {
    btn.disabled = false;
    btn.style.opacity = '1';
    btn.style.cursor = 'pointer';
    btn.title = '';
  }
}
// =====================================================

// =====================================================
// CSS: CARD + PAGINATION + HIDE SCROLLBAR + AUTOFILL
// =====================================================
if (!document.getElementById('property-card-fix')) {
  const style = document.createElement('style');
  style.id = 'property-card-fix';
  style.innerHTML = `
    ::-webkit-scrollbar {
      display: none !important;
      width: 0 !important;
      height: 0 !important;
    }

    * {
      scrollbar-width: none !important;
      -ms-overflow-style: none !important;
    }

    html, body {
      overflow-x: clip !important;
    }

    input:-webkit-autofill,
    input:-webkit-autofill:hover,
    input:-webkit-autofill:focus,
    input:-webkit-autofill:active,
    textarea:-webkit-autofill,
    textarea:-webkit-autofill:hover,
    textarea:-webkit-autofill:focus,
    textarea:-webkit-autofill:active {
      -webkit-box-shadow: 0 0 0 1000px #0F172A inset !important;
      box-shadow: 0 0 0 1000px #0F172A inset !important;
      -webkit-text-fill-color: #F8FAFC !important;
      color: #F8FAFC !important;
      caret-color: #F8FAFC !important;
      transition: background-color 99999s ease-in-out 0s !important;
    }

    main {
      position: relative !important;
      padding-bottom: 90px !important;
    }

    #paginationContainer {
      position: absolute !important;
      bottom: 20px !important;
      right: 40px !important;
      display: flex !important;
      gap: 4px !important;
      margin: 0 !important;
      padding: 0 !important;
      z-index: 40 !important;
    }

    #paginationContainer button {
      pointer-events: auto !important;
      cursor: pointer !important;
    }

    #propertyList {
      align-items: start !important;
    }

    #propertyList > .property-card {
      box-sizing: border-box !important;
      height: 204px !important;
      min-height: 204px !important;
      max-height: 204px !important;
      overflow: hidden !important;
      align-self: start !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: flex-start !important;
      position: relative !important;
      isolation: isolate !important;
      background: #1E293B !important;
      border: 2px solid #3B82F6 !important;
      border-radius: 12px !important;
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1),
                  0 4px 6px -4px rgba(0, 0, 0, 0.1) !important;
      transition: border-color 0.25s ease !important;
    }

    #propertyList > .property-card::before {
      content: "";
      position: absolute;
      top: 0;
      right: 0;
      width: 64px;
      height: 64px;
      background: rgba(59, 130, 246, 0.10);
      border-bottom-left-radius: 100%;
      pointer-events: none;
      z-index: 0;
    }

    #propertyList > .property-card > * {
      position: relative;
      z-index: 1;
    }

    #propertyList > .property-card:hover {
      border-color: #3B82F6 !important;
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1),
                  0 4px 6px -4px rgba(0, 0, 0, 0.1) !important;
    }

    @media (max-width: 768px) {
      main {
        padding-bottom: 70px !important;
      }

      #paginationContainer {
        right: 20px !important;
        bottom: 15px !important;
        z-index: 40 !important;
      }
    }
  `;
  document.head.appendChild(style);
}

// =====================================================
// OWNER DROPDOWN (CUSTOM GELAP)
// =====================================================
let ownerDropdownCfg = null;

function buildOwnerDropdown() {
  if (document.getElementById('ownerPickerDropdown')) return;

  const select = document.getElementById('filterOwner');
  if (!select) return;

  const wrap = select.parentElement;
  wrap.style.position = 'relative';

  select.style.display = 'none';

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.id = 'ownerFilterTrigger';
  trigger.style.cssText = `
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 8px 12px;
    background-color: #0F172A;
    border: 1px solid #334155;
    border-radius: 8px;
    color: #F8FAFC;
    font-size: 14px;
    font-family: inherit;
    cursor: pointer;
    text-align: left;
  `;

  const label = document.createElement('span');
  label.id = 'ownerFilterLabel';
  label.textContent = 'Semua Owner';
  label.style.cssText = 'overflow: hidden; text-overflow: ellipsis; white-space: nowrap;';

  const arrow = document.createElement('span');
  arrow.textContent = '▾';
  arrow.style.cssText = 'opacity: 0.6; font-size: 10px; margin-left: 8px; flex-shrink: 0;';

  trigger.appendChild(label);
  trigger.appendChild(arrow);
  wrap.appendChild(trigger);

  const dropdown = document.createElement('div');
  dropdown.id = 'ownerPickerDropdown';
  dropdown.style.cssText = `
    display: none;
    position: fixed;
    background-color: #1E293B;
    border: 1px solid #475569;
    border-radius: 10px;
    padding: 8px;
    z-index: 99999;
    box-shadow: 0 12px 30px rgba(0,0,0,0.5);
    box-sizing: border-box;
    color: #F1F5F9;
    overscroll-behavior: contain;
  `;

  const list = document.createElement('div');
  list.id = 'ownerPickerList';
  list.style.cssText = `
    max-height: 240px;
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    gap: 4px;
    background-color: #1E293B;
  `;
  list.style.scrollbarWidth = 'none';
  list.style.msOverflowStyle = 'none';

  dropdown.appendChild(list);
  document.body.appendChild(dropdown);

  trigger.addEventListener('click', function (e) {
    e.stopPropagation();

    if (dropdown.style.display === 'block') {
      dropdown.style.display = 'none';
      return;
    }

    openOwnerDropdown();
  });

  document.addEventListener('click', function (e) {
    if (!dropdown.contains(e.target) && !trigger.contains(e.target)) {
      dropdown.style.display = 'none';
    }
  });

  window.addEventListener('resize', function () {
    dropdown.style.display = 'none';
  });

  ownerDropdownCfg = { trigger, dropdown, list, label, select };
}

function updateOwnerTriggerLabel() {
  if (!ownerDropdownCfg) return;
  const { select, label } = ownerDropdownCfg;
  const opt = select.options[select.selectedIndex];
  label.textContent = opt ? opt.textContent : 'Semua Owner';
}

function openOwnerDropdown() {
  if (!ownerDropdownCfg) return;
  const { trigger, dropdown, list, select } = ownerDropdownCfg;

  const rect = trigger.getBoundingClientRect();
  const width = rect.width;

  let left = rect.left;
  let top = rect.bottom + 8;

  if (left + width > window.innerWidth - 10) {
    left = window.innerWidth - width - 10;
  }
  left = Math.max(10, left);

  dropdown.style.width = width + 'px';
  dropdown.style.left = left + 'px';
  dropdown.style.top = top + 'px';

  list.innerHTML = '';

  Array.from(select.options).forEach(function (opt) {
    const isSelected = select.value === opt.value;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = (isSelected ? '▸ ' : '') + opt.textContent;
    btn.style.cssText = `
      display: block;
      width: 100%;
      min-height: 44px;
      flex-shrink: 0;
      box-sizing: border-box;
      text-align: left;
      padding: 10px 12px;
      border-radius: 7px;
      color: #F1F5F9;
      background-color: ${isSelected ? '#334155' : '#1E293B'};
      font-size: 13px;
      font-weight: ${isSelected ? '700' : '500'};
      cursor: pointer;
      border: none;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    `;

    btn.addEventListener('mouseenter', function () {
      btn.style.backgroundColor = '#334155';
    });

    btn.addEventListener('mouseleave', function () {
      btn.style.backgroundColor = select.value === opt.value ? '#334155' : '#1E293B';
    });

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      select.value = opt.value;
      updateOwnerTriggerLabel();
      dropdown.style.display = 'none';
      handleOwnerFilterChange(opt.value);
    });

    list.appendChild(btn);
  });

  dropdown.style.display = 'block';

  const dh = dropdown.getBoundingClientRect().height;
  if (top + dh > window.innerHeight - 10) {
    top = Math.max(10, window.innerHeight - dh - 10);
    dropdown.style.top = top + 'px';
  }
}

function populateOwnerOptions() {
  const select = document.getElementById('filterOwner');
  if (!select) return;

  const current = select.value;

  const owners = new Set();
  allProps.forEach(function (p) {
    const o = (p.ownerName || '').trim();
    if (o) owners.add(o);
  });

  select.innerHTML = '<option value="">Semua Owner</option>';
  Array.from(owners).sort().forEach(function (name) {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    select.appendChild(opt);
  });

  if (current && owners.has(current)) {
    select.value = current;
  } else {
    select.value = '';
    filterOwner = '';
  }

  updateOwnerTriggerLabel();
}

// =====================================================
// FILTER HANDLERS
// =====================================================
function handleSearchInput() {
  const input = document.getElementById('propertySearch');
  searchQuery = (input ? input.value : '').trim();
  currentPage = 1;
  renderGrid();
}

function handleOwnerFilterChange(value) {
  filterOwner = value || '';
  currentPage = 1;
  renderGrid();
}
// =====================================================

async function loadProperties() {
  try {
    const res = await apiFetch('/api/properties');
    allProps = res.data || [];

    populateOwnerOptions();
    renderGrid();

  } catch (err) {
    console.error(err);
    document.getElementById('propertyList').innerHTML = '<div class="col-span-full text-center py-10 text-red-400 font-semibold">Gagal memuat data properti.</div>';
  }
}

function renderGrid() {
  const container = document.getElementById('propertyList');

  if (allProps.length === 0) {
    currentPage = 1;
    container.innerHTML = '<div class="col-span-full text-center py-10 text-slate-500 border border-[#334155] rounded-lg font-semibold">Belum ada properti.</div>';
    renderPagination(1);
    return;
  }

  let filteredProps = allProps.filter(function (p) {
    if (filterOwner && (p.ownerName || '').trim() !== filterOwner) return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const haystack = [
        p.name || '',
        p.ownerName || '',
        p.address || '',
        p.email || '',
        p.phone || ''
      ].join(' ').toLowerCase();

      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  if (filteredProps.length === 0) {
    currentPage = 1;
    container.innerHTML = '<div class="col-span-full text-center py-10 text-slate-500 border border-[#334155] rounded-lg font-semibold">Tidak ada properti yang cocok dengan filter.</div>';
    renderPagination(1);
    return;
  }

  const totalPages = Math.ceil(filteredProps.length / itemsPerPage);

  if (currentPage > totalPages) currentPage = totalPages;
  if (currentPage < 1) currentPage = 1;

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedProps = filteredProps.slice(startIndex, endIndex);

  container.innerHTML = paginatedProps.map(p => {
    const actionButtons = (currentUser && currentUser.role === 'admin')
      ? `
        <div style="margin-top:auto; padding-top:8px; border-top:2px solid #64748B;">
          <div class="flex justify-end gap-2">
            <button onclick="editProp(${Number(p.id)})" class="px-2.5 py-1 text-[10px] font-bold text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 rounded border border-indigo-500/30 transition">✏️ Edit</button>
            <button onclick="deleteProp(${Number(p.id)})" class="px-2.5 py-1 text-[10px] font-bold text-red-400 bg-red-500/10 hover:bg-red-500/20 rounded border border-red-500/30 transition">🗑️ Hapus</button>
          </div>
        </div>
      ` : '';

    const safeName = escapeHTML(p.name);
    const safeOwner = escapeHTML(p.ownerName || '-');
    const safeAddress = escapeHTML(p.address || 'Alamat belum diisi');
    const safeEmail = p.email ? escapeHTML(p.email) : '';
    const safePhone = p.phone ? escapeHTML(p.phone) : '';

    return `
      <div class="property-card bg-[#1E293B] border-2 border-blue-500 rounded-xl shadow-lg p-4 flex flex-col overflow-hidden"
           style="box-sizing:border-box; height:204px; min-height:204px; max-height:204px; justify-content:flex-start;">

        <div class="flex items-center gap-2.5" style="margin-bottom:10px;">
          <div class="w-7 h-7 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center flex-shrink-0">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
          </div>
          <h3 class="font-bold text-base text-white truncate" title="${safeName}">${safeName}</h3>
        </div>

        <div class="flex flex-col gap-1.5 min-w-0">
          <div class="text-xs text-gray-300 flex items-center gap-2 min-w-0">
            <svg class="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
            <span class="font-bold text-indigo-400 truncate" title="${safeOwner}">${safeOwner}</span>
          </div>

          <div class="text-xs font-medium text-gray-300 flex items-center gap-2 min-w-0">
            <svg class="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
            <span class="truncate" title="${safeAddress}">${safeAddress}</span>
          </div>

          ${safeEmail ? `
          <div class="text-xs font-medium text-gray-300 flex items-center gap-2 min-w-0">
            <svg class="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>
            <span class="truncate" title="${safeEmail}">${safeEmail}</span>
          </div>` : ''}

          ${safePhone ? `
          <div class="text-xs font-medium text-gray-300 flex items-center gap-2 min-w-0">
            <svg class="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a2 2 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg>
            <span class="truncate" title="${safePhone}">${safePhone}</span>
          </div>` : ''}
        </div>

        ${actionButtons}
      </div>
    `;
  }).join('');

  renderPagination(totalPages || 1);
}

// === FUNGSI PAGINATION ===
function renderPagination(totalPages) {
  const listContainer = document.getElementById('propertyList');
  let paginationContainer = document.getElementById('paginationContainer');

  if (!paginationContainer) {
    paginationContainer = document.createElement('div');
    paginationContainer.id = 'paginationContainer';
    listContainer.parentNode.insertBefore(paginationContainer, listContainer.nextSibling);
  }

  const pages = Math.max(1, totalPages);
  let html = '';

  const prevDisabled = currentPage === 1;
  html += `<button type="button" onclick="changePage(${currentPage - 1})" ${prevDisabled ? 'disabled' : ''} class="px-2 py-1 text-xs text-slate-400 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed">Prev</button>`;

  const maxVisible = 3;
  let startPage = Math.max(1, currentPage - 1);
  let endPage = Math.min(pages, startPage + maxVisible - 1);

  if (endPage - startPage + 1 < maxVisible) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  for (let i = startPage; i <= endPage; i++) {
    const isActive = currentPage === i;
    const btnClass = isActive ? 'text-blue-400 font-bold' : 'text-slate-400 hover:text-white';

    html += `<button type="button" onclick="changePage(${i})" class="w-6 h-6 flex items-center justify-center text-xs transition ${btnClass}">${i}</button>`;
  }

  const nextDisabled = currentPage === pages;
  html += `<button type="button" onclick="changePage(${currentPage + 1})" ${nextDisabled ? 'disabled' : ''} class="px-2 py-1 text-xs text-slate-400 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed">Next</button>`;

  paginationContainer.innerHTML = html;
}

window.changePage = function (page) {
  currentPage = page;
  renderGrid();
};
// ====================================

// FUNGSI MENAMBAH BARIS UNIT
window.addUnitInput = function(name = '', id = '') {
  const container = document.getElementById('unitInputsContainer');
  const div = document.createElement('div');
  div.className = 'flex gap-2 items-center unit-row animate-fade-in-down';

  const safeName = escapeHTML(name);
  const safeId = id ? escapeHTML(String(id)) : '';

  div.innerHTML = `
    <input type="hidden" class="unit-id-input" value="${safeId}">
    <input type="text" class="unit-name-input w-full px-4 py-2 bg-[#0F172A] border border-[#475569] rounded-md text-white text-sm focus:ring-1 focus:ring-indigo-500 outline-none" value="${safeName}">
    <button type="button" class="btn-remove-unit p-2 text-red-400 hover:bg-red-500/10 rounded transition">❌</button>
  `;

  container.appendChild(div);

  container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });

  const newInput = div.querySelector('.unit-name-input');
  newInput.focus({ preventScroll: true });

  // Konfirmasi sebelum hapus unit (seragam dgn customConfirm)
  const removeBtn = div.querySelector('.btn-remove-unit');
  removeBtn.addEventListener('click', async function () {
    const currentName = newInput.value.trim() || 'ini';

    const ok = await customConfirm(
      'Yakin ingin menghapus unit (' + escapeHTML(currentName) + ') secara permanen? Tindakan ini tidak bisa dibatalkan.',
      {
        title: 'Hapus Unit',
        confirmText: 'Ya, Hapus',
        cancelText: 'Batal',
        confirmColor: '#ef4444'
      }
    );

    if (ok) {
      div.remove();
      updateSaveBtnState();
    }
  });

  // Update state tombol tiap user ngetik di nama unit
  newInput.addEventListener('input', updateSaveBtnState);

  // Update state saat baris baru ditambah (kemungkinan masih kosong)
  updateSaveBtnState();
};

window.openModal = function () {
  if (!currentUser || currentUser.role !== 'admin') {
    showToast('Anda tidak memiliki izin menambah properti.', 'error');
    return;
  }

  document.getElementById('formProp').reset();
  document.getElementById('propId').value = '';
  document.getElementById('unitInputsContainer').innerHTML = '';
  document.getElementById('modalTitle').textContent = 'Tambah Properti';
  document.getElementById('modalProp').classList.remove('hidden');
  document.getElementById('modalProp').classList.add('flex');

  // Reset state tombol
  const btn = document.querySelector('#formProp button[type="submit"]');
  if (btn) {
    btn.disabled = false;
    btn.style.opacity = '1';
    btn.style.cursor = 'pointer';
    btn.title = '';
  }
};

window.closeModal = function () {
  document.getElementById('modalProp').classList.add('hidden');
  document.getElementById('modalProp').classList.remove('flex');
};

document.getElementById('modalProp').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});

window.editProp = function (id) {
  if (!currentUser || currentUser.role !== 'admin') {
    showToast('Anda tidak memiliki izin mengedit properti.', 'error');
    return;
  }

  const p = allProps.find(x => x.id === id);
  if (!p) return;

  document.getElementById('propId').value = p.id;
  document.getElementById('propName').value = p.name;
  document.getElementById('propOwnerName').value = p.ownerName || '';
  document.getElementById('propAddress').value = p.address || '';
  document.getElementById('propEmail').value = p.email || '';
  document.getElementById('propPhone').value = p.phone || '';

  const container = document.getElementById('unitInputsContainer');
  container.innerHTML = '';

  if (p.units && p.units.length > 0) {
    p.units.forEach(u => addUnitInput(u.name, u.id));
  }

  document.getElementById('modalTitle').textContent = 'Edit Properti';
  document.getElementById('modalProp').classList.remove('hidden');
  document.getElementById('modalProp').classList.add('flex');

  // Update state tombol setelah render semua unit
  updateSaveBtnState();
};

// =====================================================
// HAPUS PROPERTI (pakai customConfirm seragam)
// =====================================================
window.deleteProp = async function (id) {
  if (!currentUser || currentUser.role !== 'admin') {
    showToast('Anda tidak memiliki izin menghapus properti.', 'error');
    return;
  }

  if (isDeletingProperty) return;

  const property = allProps.find(p => String(p.id) === String(id));
  if (!property) return;

  const safeName = escapeHTML(property.name || 'ini');

  const confirmed = await customConfirm(
    'Yakin ingin menghapus property (' + safeName + ') secara permanen? Semua data unit di dalamnya juga akan terhapus. Tindakan ini tidak bisa dibatalkan.',
    {
      title: 'Hapus Property',
      confirmText: 'Ya, Hapus',
      cancelText: 'Batal',
      confirmColor: '#ef4444'
    }
  );

  if (!confirmed) return;

  isDeletingProperty = true;

  try {
    await apiFetch('/api/properties/' + encodeURIComponent(id), {
      method: 'DELETE'
    });

    await loadProperties();

    showToast('Properti berhasil dihapus.', 'success');

  } catch (err) {
    console.error('Gagal menghapus properti:', err);
    showToast('Gagal hapus: ' + err.message, 'error');

  } finally {
    isDeletingProperty = false;
  }
};

// Submit Form
document.getElementById('formProp').addEventListener('submit', async function (e) {
  e.preventDefault();

  if (!currentUser || currentUser.role !== 'admin') {
    showToast('Anda tidak memiliki izin menyimpan properti.', 'error');
    return;
  }

  const id = document.getElementById('propId').value;
  const btn = this.querySelector('button[type="submit"]');

  if (!btn || btn.disabled) return;

  // Guard: kalau masih ada error custom, block
  const customErrors = getCustomFormErrors();
  if (customErrors.length > 0) {
    showToast(customErrors[0], 'error');
    updateSaveBtnState();
    return;
  }

  const originalText = btn.textContent;

  btn.dataset.saving = '1';
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  const unitRows = document.querySelectorAll('.unit-row');
  const units = [];

  unitRows.forEach(row => {
    const unitId = row.querySelector('.unit-id-input').value;
    const unitName = row.querySelector('.unit-name-input').value.trim();

    if (unitName !== '') {
      units.push({
        id: unitId ? Number(unitId) : null,
        name: unitName
      });
    }
  });

  const unitNames = units.map(u =>
    u.name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('id')
  );

  const hasDuplicate = new Set(unitNames).size !== unitNames.length;

  if (hasDuplicate) {
    showToast('Gagal: Ada nama unit yang sama. Silakan bedakan namanya!', 'error');
    btn.dataset.saving = '';
    btn.textContent = originalText;
    updateSaveBtnState();
    return;
  }

  const body = {
    name: document.getElementById('propName').value.trim(),
    ownerName: document.getElementById('propOwnerName').value.trim(),
    address: document.getElementById('propAddress').value.trim(),
    email: document.getElementById('propEmail').value.trim(),
    phone: document.getElementById('propPhone').value.trim(),
    units: units
  };

  try {
    if (id) {
      await apiFetch('/api/properties/' + encodeURIComponent(id), {
        method: 'PATCH',
        body: JSON.stringify(body)
      });
    } else {
      await apiFetch('/api/properties', {
        method: 'POST',
        body: JSON.stringify(body)
      });
    }

    if (!id) currentPage = 1;

    closeModal();
    await loadProperties();

    showToast(
      id ? 'Properti berhasil diperbarui.' : 'Properti berhasil ditambahkan.',
      'success'
    );

  } catch (err) {
    console.error('Gagal menyimpan properti:', err);

    if (err.message && err.message.includes('Unique constraint')) {
      showToast('Gagal: Nama unit tidak boleh ada yang sama!', 'error');
    } else {
      showToast('Gagal simpan: ' + err.message, 'error');
    }

  } finally {
    btn.dataset.saving = '';
    btn.textContent = originalText;
    updateSaveBtnState();
  }
});

// =====================================================
// BIND SEARCH & OWNER FILTER
// =====================================================
document.addEventListener('DOMContentLoaded', function () {
  buildOwnerDropdown();

  const searchInput = document.getElementById('propertySearch');
  if (searchInput) {
    searchInput.addEventListener('input', handleSearchInput);
  }

  // Re-check tombol tiap ada input/change di form
  const formProp = document.getElementById('formProp');
  if (formProp) {
    formProp.addEventListener('input', updateSaveBtnState);
    formProp.addEventListener('change', updateSaveBtnState);
  }
});

// Jalankan saat halaman dimuat
loadProperties();