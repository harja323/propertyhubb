if (!requireAuth()) throw new Error('Not logged in');
const currentUser = getUser();

if (currentUser && currentUser.role !== 'admin') {
  const addBtn = document.getElementById('btnAddProperty');
  if (addBtn) addBtn.style.display = 'none';
}

function hideAdminFiltersForOwner() {
  if (currentUser && currentUser.role === 'admin') return;

  const searchEl = document.getElementById('propertySearch');
  const select = document.getElementById('filterOwner');
  const trigger = document.getElementById('ownerFilterTrigger');

  if (searchEl) searchEl.style.display = 'none';
  if (select) select.style.display = 'none';
  if (trigger) trigger.style.display = 'none';

  const searchWrap = searchEl ? searchEl.parentElement : null;
  const ownerWrap = select ? select.parentElement : null;

  if (searchWrap && ownerWrap && searchWrap.parentElement === ownerWrap.parentElement) {
    const bar = searchWrap.parentElement;
    if (bar && bar.tagName !== 'MAIN' && bar.tagName !== 'BODY' && bar.id !== 'propertyList') {
      const onlyFilters = Array.from(bar.children).every(child =>
        child === searchWrap ||
        child === ownerWrap ||
        child.contains(searchEl) ||
        child.contains(select)
      );

      if (onlyFilters) {
        bar.style.display = 'none';
        return;
      }
    }
  }

  if (searchWrap && searchWrap.tagName !== 'MAIN' && searchWrap.tagName !== 'BODY') {
    searchWrap.style.display = 'none';
  }

  if (ownerWrap && ownerWrap.tagName !== 'MAIN' && ownerWrap.tagName !== 'BODY') {
    ownerWrap.style.display = 'none';
  }
}

if (document.readyState !== 'loading') {
  hideAdminFiltersForOwner();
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

// --- VARIABEL FILTER ---
let searchQuery = '';
let filterOwner = '';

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
// CUSTOM CONFIRM MODAL (GLASS)
// =====================================================
function customConfirm(message, options = {}) {
  return new Promise(function (resolve) {
    const title = options.title || 'Konfirmasi';
    const confirmText = options.confirmText || 'Ya, Hapus';
    const cancelText = options.cancelText || 'Batal';
    const confirmColor = options.confirmColor || '#ef4444';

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
      background: rgba(0, 0, 0, 0.60);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      animation: confirmFadeIn 0.18s ease;
    `;

    const modal = document.createElement('div');
    modal.style.cssText = `
      width: 100%;
      max-width: 380px;
      background: linear-gradient(165deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.06) 100%);
      border: 1px solid rgba(255,255,255,0.16);
      border-radius: 18px;
      box-shadow:
        inset 0 1px 0 rgba(255,255,255,0.24),
        0 24px 60px rgba(0,0,0,0.55);
      backdrop-filter: blur(34px) saturate(190%);
      -webkit-backdrop-filter: blur(34px) saturate(190%);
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
        color: #CBD5E1;
        margin-bottom: 20px;
        word-break: break-word;
      ">
        ${message}
      </div>

      <div style="display:flex; justify-content:flex-end; gap:10px;">
        <button type="button" id="confirmCancelBtn" style="
          padding: 10px 16px;
          border-radius: 0.75rem;
          border: 1px solid rgba(255,255,255,0.14);
          background: rgba(255,255,255,0.04);
          color: #F8FAFC;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          font-family: inherit;
        ">${cancelText}</button>

        <button type="button" id="confirmOkBtn" style="
          padding: 10px 16px;
          border-radius: 0.75rem;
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
// CSS: CARD + PAGINATION + HIDE SCROLLBAR + OWNER TRIGGER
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
      align-items: center !important;
      gap: 6px !important;
      margin: 0 !important;
      padding: 0 !important;
      z-index: 40 !important;
      background: transparent !important;
      border: none !important;
      border-radius: 0 !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      box-shadow: none !important;
    }

    #paginationContainer button {
      pointer-events: auto !important;
      cursor: pointer !important;
      background: transparent !important;
      border: none !important;
    }

    #paginationContainer button:disabled {
      opacity: 0.55 !important;
      cursor: not-allowed !important;
    }

    #propertyList {
      align-items: start !important;
    }

    #propertyList > .property-card {
      box-sizing: border-box !important;
      height: 204px !important;
      min-height: 204px !important;
      max-height: 204px !important;
      padding: 16px 16px 12px 16px !important;
      overflow: hidden !important;
      align-self: start !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: flex-start !important;
      position: relative !important;
      isolation: isolate !important;
      background: linear-gradient(
        160deg,
        rgba(255,255,255,0.11) 0%,
        rgba(255,255,255,0.035) 50%,
        rgba(255,255,255,0.07) 100%
      ) !important;
      border: 2px solid rgba(59,130,246,0.55) !important;
      border-radius: 24px !important;
      box-shadow:
        inset 0 1px 0 rgba(255,255,255,0.24),
        inset 1px 0 0 rgba(255,255,255,0.10),
        inset -1px 0 0 rgba(255,255,255,0.08),
        inset 0 -1px 0 rgba(0,0,0,0.55),
        0 20px 50px rgba(0,0,0,0.60),
        0 8px 20px rgba(0,0,0,0.45) !important;
      backdrop-filter: blur(44px) saturate(190%) !important;
      -webkit-backdrop-filter: blur(44px) saturate(190%) !important;
      transition:
        transform 0.25s cubic-bezier(0.4, 0, 0.2, 1),
        box-shadow 0.25s cubic-bezier(0.4, 0, 0.2, 1) !important;
    }

    #propertyList > .property-card::before {
      content: "";
      position: absolute;
      top: 0;
      right: 0;
      width: 72px;
      height: 72px;
      background: radial-gradient(circle at top right, rgba(99,102,241,0.22), transparent 70%);
      pointer-events: none;
      z-index: 0;
    }

    #propertyList > .property-card > * {
      position: relative;
      z-index: 1;
    }

    @media (hover: hover) {
      #propertyList > .property-card:hover {
        transform: translateY(-3px) !important;
        box-shadow:
          inset 0 1px 0 rgba(255,255,255,0.32),
          inset 1px 0 0 rgba(255,255,255,0.14),
          inset -1px 0 0 rgba(255,255,255,0.10),
          inset 0 -1px 0 rgba(0,0,0,0.55),
          0 28px 70px rgba(0,0,0,0.75),
          0 10px 24px rgba(0,0,0,0.55) !important;
      }
    }

    #ownerFilterTrigger {
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      gap: 8px !important;
      width: 100% !important;
      min-width: 0 !important;
      max-width: 100% !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
      border-radius: 0.9rem !important;
      background: linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 100%) !important;
      border: 1px solid rgba(255,255,255,0.14) !important;
      backdrop-filter: blur(16px) saturate(170%) !important;
      -webkit-backdrop-filter: blur(16px) saturate(170%) !important;
      box-shadow:
        inset 0 1px 0 rgba(255,255,255,0.14),
        inset 0 -1px 0 rgba(0,0,0,0.45) !important;
      color: #F8FAFC !important;
      cursor: pointer !important;
      text-align: left !important;
    }

    #ownerFilterTrigger > span:first-child {
      flex: 1 1 auto !important;
      min-width: 0 !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      white-space: nowrap !important;
      text-align: left !important;
    }

    #ownerFilterTrigger > span:last-child {
      opacity: 0.6 !important;
      font-size: 10px !important;
      flex-shrink: 0 !important;
      line-height: 1 !important;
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
// OWNER DROPDOWN (GLASS)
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
    gap: 8px;
    width: 100%;
    padding: 8px 12px;
    box-sizing: border-box;
    background: linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 100%);
    border: 1px solid rgba(255,255,255,0.14);
    border-radius: 0.9rem;
    backdrop-filter: blur(16px) saturate(170%);
    -webkit-backdrop-filter: blur(16px) saturate(170%);
    box-shadow:
      inset 0 1px 0 rgba(255,255,255,0.14),
      inset 0 -1px 0 rgba(0,0,0,0.45);
    color: #F8FAFC;
    font-size: 14px;
    font-family: inherit;
    cursor: pointer;
    text-align: left;
    overflow: hidden;
  `;

  const label = document.createElement('span');
  label.id = 'ownerFilterLabel';
  label.textContent = 'Semua Owner';
  label.style.cssText = 'flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: left;';

  const arrow = document.createElement('span');
  arrow.textContent = '▼';
  arrow.style.cssText = 'opacity: 0.6; font-size: 10px; margin-left: 8px; flex-shrink: 0; line-height: 1;';

  trigger.appendChild(label);
  trigger.appendChild(arrow);
  wrap.appendChild(trigger);

  const dropdown = document.createElement('div');
  dropdown.id = 'ownerPickerDropdown';
  dropdown.style.cssText = `
    display: none;
    position: fixed;
    background: linear-gradient(165deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.06) 100%);
    border: 1px solid rgba(255,255,255,0.16);
    border-radius: 16px;
    padding: 8px;
    z-index: 99999;
    box-shadow:
      inset 0 1px 0 rgba(255,255,255,0.24),
      inset 0 -1px 0 rgba(0,0,0,0.50),
      0 20px 50px rgba(0,0,0,0.70);
    backdrop-filter: blur(34px) saturate(190%);
    -webkit-backdrop-filter: blur(34px) saturate(190%);
    box-sizing: border-box;
    color: #F1F5F9;
    overscroll-behavior: contain;
    flex-direction: column;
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
    background: transparent;
    scrollbar-width: none;
    -ms-overflow-style: none;
  `;

  dropdown.appendChild(list);
  document.body.appendChild(dropdown);

  trigger.addEventListener('click', function (e) {
    e.stopPropagation();

    if (dropdown.style.display === 'flex') {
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
      border-radius: 10px;
      color: #F1F5F9;
      background-color: ${isSelected ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.04)'};
      font-size: 13px;
      font-weight: ${isSelected ? '700' : '500'};
      cursor: pointer;
      border: 1px solid ${isSelected ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.04)'};
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      box-shadow: ${isSelected ? 'inset 0 1px 0 rgba(255,255,255,0.20)' : 'none'};
      transition: background-color .15s ease, border-color .15s ease;
    `;

    btn.addEventListener('mouseenter', function () {
      btn.style.backgroundColor = 'rgba(255,255,255,0.12)';
      btn.style.borderColor = 'rgba(255,255,255,0.14)';
    });

    btn.addEventListener('mouseleave', function () {
      const selNow = select.value === opt.value;
      btn.style.backgroundColor =
        selNow ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.04)';
      btn.style.borderColor =
        selNow ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.04)';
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

  dropdown.style.display = 'flex';

  const dh = dropdown.getBoundingClientRect().height;
  if (top + dh > window.innerHeight - 10) {
    top = Math.max(10, window.innerHeight - dh - 10);
    dropdown.style.top = top + 'px';
  }
}

function populateOwnerOptions() {
  if (!currentUser || currentUser.role !== 'admin') return;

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
  if (!currentUser || currentUser.role !== 'admin') return;

  const input = document.getElementById('propertySearch');
  searchQuery = (input ? input.value : '').trim();
  currentPage = 1;
  renderGrid();
}

function handleOwnerFilterChange(value) {
  if (!currentUser || currentUser.role !== 'admin') return;

  filterOwner = value || '';
  currentPage = 1;
  renderGrid();
}

async function loadProperties() {
  try {
    const res = await apiFetch('/api/properties');
    allProps = res.data || [];

    populateOwnerOptions();
    renderGrid();

  } catch (err) {
    console.error(err);
    document.getElementById('propertyList').innerHTML =
      '<div class="col-span-full text-center py-10 text-rose-300 font-semibold" style="background:linear-gradient(160deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%); border:1px solid rgba(255,255,255,0.10); border-radius:20px;">Gagal memuat data properti.</div>';
  }
}

function renderGrid() {
  const container = document.getElementById('propertyList');

  if (!currentUser || currentUser.role !== 'admin') {
    filterOwner = '';
    searchQuery = '';
  }

  if (allProps.length === 0) {
    currentPage = 1;
    container.innerHTML =
      '<div class="col-span-full text-center py-10 text-slate-400 font-semibold" style="background:linear-gradient(160deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%); border:1px solid rgba(255,255,255,0.10); border-radius:20px;">Belum ada properti.</div>';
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
    container.innerHTML =
      '<div class="col-span-full text-center py-10 text-slate-400 font-semibold" style="background:linear-gradient(160deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%); border:1px solid rgba(255,255,255,0.10); border-radius:20px;">Tidak ada properti yang cocok dengan filter.</div>';
    renderPagination(1);
    return;
  }

  const totalPages = Math.ceil(filteredProps.length / itemsPerPage);

  if (currentPage > totalPages) currentPage = totalPages;
  if (currentPage < 1) currentPage = 1;

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedProps = filteredProps.slice(startIndex, endIndex);

  const labelStyle = 'display:inline-flex; align-items:center; justify-content:space-between; width:64px; flex-shrink:0; font-size:10px; font-weight:700; color:#94A3B8; text-transform:uppercase; letter-spacing:0.04em; white-space:nowrap;';

  container.innerHTML = paginatedProps.map(p => {
    let actionButtons = '';

    if (currentUser && currentUser.role === 'admin') {
      actionButtons = `
        <div style="margin-top:auto; padding-top:10px; border-top:1px solid rgba(255,255,255,0.10);">
          <div class="flex justify-end gap-2">
            <button onclick="editProp(${Number(p.id)})"
              class="px-2.5 py-1 text-[10px] font-bold transition whitespace-nowrap"
              style="color:#A5B4FC; background:rgba(99,102,241,0.16); border:1px solid rgba(129,140,248,0.28); border-radius:0.6rem;">
              ✏️ Edit
            </button>
            <button onclick="deleteProp(${Number(p.id)})"
              class="px-2.5 py-1 text-[10px] font-bold transition whitespace-nowrap"
              style="color:#FB7185; background:rgba(244,63,94,0.14); border:1px solid rgba(251,113,133,0.28); border-radius:0.6rem;">
              🗑️ Hapus
            </button>
          </div>
        </div>
      `;
    } else if (currentUser && currentUser.role === 'owner') {
      actionButtons = `
        <div style="margin-top:auto; padding-top:10px; border-top:1px solid rgba(255,255,255,0.10);">
          <div class="flex justify-end gap-2">
            <button onclick="openOwnerPropertyUnits(${Number(p.id)})"
              class="px-3 py-1 text-[10px] font-bold transition whitespace-nowrap"
              title="Lihat Unit"
              style="color:#67E8F9; background:rgba(6,182,212,0.14); border:1px solid rgba(34,211,238,0.28); border-radius:0.6rem;">
              Lihat Unit
            </button>
          </div>
        </div>
      `;
    }

    const safeName = escapeHTML(p.name);
    const safeOwner = escapeHTML(p.ownerName || '-');
    const safeAddress = escapeHTML(p.address || 'Alamat belum diisi');
    const safeEmail = p.email ? escapeHTML(p.email) : '';
    const safePhone = p.phone ? escapeHTML(p.phone) : '';

    return `
      <div class="property-card p-4 flex flex-col overflow-hidden"
           style="background:linear-gradient(160deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.035) 50%, rgba(255,255,255,0.07) 100%); border:2px solid rgba(59,130,246,0.55); border-radius:24px; box-shadow: inset 0 1px 0 rgba(255,255,255,0.24), inset 1px 0 0 rgba(255,255,255,0.10), inset -1px 0 0 rgba(255,255,255,0.08), inset 0 -1px 0 rgba(0,0,0,0.55), 0 20px 50px rgba(0,0,0,0.60), 0 8px 20px rgba(0,0,0,0.45); backdrop-filter: blur(44px) saturate(190%); -webkit-backdrop-filter: blur(44px) saturate(190%); box-sizing:border-box; height:204px; min-height:204px; max-height:204px; justify-content:flex-start;">

        <div class="flex items-center gap-2.5" style="margin-bottom:10px;">
          <div class="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
               style="background:rgba(99,102,241,0.16); color:#C7D2FE; border:1px solid rgba(165,180,252,0.22); box-shadow:inset 0 1px 0 rgba(255,255,255,0.18);">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
          </div>
          <h3 class="font-bold text-base text-white truncate" title="${safeName}">${safeName}</h3>
        </div>

        <div class="flex flex-col gap-1.5 min-w-0">
          <div class="text-xs text-slate-300 flex items-center gap-2 min-w-0">
            <span style="${labelStyle}"><span>Nama</span><span>:</span></span>
            <span class="font-bold truncate" style="color:#A5B4FC !important;" title="${safeOwner}">${safeOwner}</span>
          </div>

          <div class="text-xs font-medium text-slate-300 flex items-center gap-2 min-w-0">
            <span style="${labelStyle}"><span>Alamat</span><span>:</span></span>
            <span class="truncate" title="${safeAddress}">${safeAddress}</span>
          </div>

          ${safeEmail ? `
          <div class="text-xs font-medium text-slate-300 flex items-center gap-2 min-w-0">
            <span style="${labelStyle}"><span>Email</span><span>:</span></span>
            <span class="truncate" title="${safeEmail}">${safeEmail}</span>
          </div>` : ''}

          ${safePhone ? `
          <div class="text-xs font-medium text-slate-300 flex items-center gap-2 min-w-0">
            <span style="${labelStyle}"><span>Telepon</span><span>:</span></span>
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

  html += `<button type="button" onclick="changePage(${currentPage - 1})" ${prevDisabled ? 'disabled' : ''} class="px-2 py-1 text-xs transition disabled:opacity-40 disabled:cursor-not-allowed" style="color:${prevDisabled ? '#64748B' : '#CBD5E1'};">Prev</button>`;

  const maxVisible = 3;
  let startPage = Math.max(1, currentPage - 1);
  let endPage = Math.min(pages, startPage + maxVisible - 1);

  if (endPage - startPage + 1 < maxVisible) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  for (let i = startPage; i <= endPage; i++) {
    const isActive = currentPage === i;

    html += `<button type="button" onclick="changePage(${i})" class="w-6 h-6 flex items-center justify-center text-xs transition" style="color:${isActive ? '#67E8F9' : '#94A3B8'}; font-weight:${isActive ? '800' : '600'};">${i}</button>`;
  }

  const nextDisabled = currentPage === pages;

  html += `<button type="button" onclick="changePage(${currentPage + 1})" ${nextDisabled ? 'disabled' : ''} class="px-2 py-1 text-xs transition disabled:opacity-40 disabled:cursor-not-allowed" style="color:${nextDisabled ? '#64748B' : '#CBD5E1'};">Next</button>`;

  paginationContainer.innerHTML = html;
}

window.changePage = function (page) {
  currentPage = page;
  renderGrid();
};

// =====================================================
// NAVIGASI OWNER KE HALAMAN DAFTAR UNIT
// =====================================================
window.openOwnerPropertyUnits = function (id) {
  if (!currentUser || currentUser.role !== 'owner') return;
  window.location.href = '/owner-units.html?propertyId=' + encodeURIComponent(id);
};

// FUNGSI MENAMBAH BARIS UNIT
window.addUnitInput = function(name = '', id = '') {
  const container = document.getElementById('unitInputsContainer');
  const div = document.createElement('div');
  div.className = 'flex gap-2 items-center unit-row animate-fade-in-down';

  const safeName = escapeHTML(name);
  const safeId = id ? escapeHTML(String(id)) : '';

  div.innerHTML = `
    <input type="hidden" class="unit-id-input" value="${safeId}">
    <input type="text" class="unit-name-input w-full px-4 py-2 text-sm focus:ring-1 focus:ring-indigo-500 outline-none"
           value="${safeName}"
           style="background:rgba(255,255,255,0.06) !important; border:1px solid rgba(255,255,255,0.14) !important; border-radius:0.75rem !important; color:#F8FAFC !important;">
    <button type="button" class="btn-remove-unit p-2 transition"
            style="color:#FB7185; background:rgba(244,63,94,0.10); border:1px solid rgba(251,113,133,0.22); border-radius:0.5rem;">❌</button>
  `;

  container.appendChild(div);

  container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });

  const newInput = div.querySelector('.unit-name-input');
  newInput.focus({ preventScroll: true });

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

  newInput.addEventListener('input', updateSaveBtnState);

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

  updateSaveBtnState();
};

// HAPUS PROPERTI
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
  if (currentUser && currentUser.role === 'admin') {
    buildOwnerDropdown();

    const searchInput = document.getElementById('propertySearch');
    if (searchInput) {
      searchInput.addEventListener('input', handleSearchInput);
    }
  } else {
    hideAdminFiltersForOwner();
  }

  const formProp = document.getElementById('formProp');
  if (formProp) {
    formProp.addEventListener('input', updateSaveBtnState);
    formProp.addEventListener('change', updateSaveBtnState);
  }
});

// Jalankan saat halaman dimuat
loadProperties();