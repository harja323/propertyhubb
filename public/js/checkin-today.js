if (!requireAuth()) throw new Error('Not logged in');

const OTA_COLORS = {
  airbnb:  { bg: '#FF5A5F', label: 'Airbnb' },
  booking: { bg: '#003580', label: 'Booking.com' },
  agoda:   { bg: '#5B2C87', label: 'Agoda' },
  trip:    { bg: '#287DFA', label: 'Trip.com' },
  manual:  { bg: '#64748B', label: 'Manual' }
};

let allBookings = [];
let allProperties = [];
let allUnits = [];
let currentUnitOptions = [];

const now = new Date();
const todayStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

document.getElementById('todayDate').textContent =
  dayNames[now.getDay()] + ', ' + now.getDate() + ' ' + monthNames[now.getMonth()] + ' ' + now.getFullYear();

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
    renderList();
  }
});

// =========================================
// INJEKSI CSS PAGINATION + FIX BOX CHECK-IN
// =========================================
if (!document.getElementById('pagination-css-fix')) {
  const style = document.createElement('style');
  style.id = 'pagination-css-fix';
  style.innerHTML = `
    /* Hilangkan garis scrollbar global (Chrome/Edge/Safari) */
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
      overflow-x: clip !important;
    }

    main {
      position: relative !important;
      min-height: calc(100vh - 73px) !important;
      min-height: calc(100dvh - 73px) !important;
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
      z-index: 9999 !important;
    }

    #paginationContainer button {
      pointer-events: auto !important;
      cursor: pointer !important;
    }

    #checkinList {
      align-items: start !important;
    }

    #checkinList > .checkin-card {
      box-sizing: border-box !important;
      height: 192px !important;
      min-height: 192px !important;
      max-height: 192px !important;
      overflow: hidden !important;
      align-self: start !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: flex-start !important;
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

      #checkinList > .checkin-card {
        height: 192px !important;
        min-height: 192px !important;
        max-height: 192px !important;
      }
    }
  `;
  document.head.appendChild(style);
}

// =========================================
// DROPDOWN PROPERTY (PINNED + SCROLL)
// =========================================
function createPropertyDropdown() {
  if (document.getElementById('propertyPickerDropdown')) return;

  const dropdown = document.createElement('div');
  dropdown.id = 'propertyPickerDropdown';

  dropdown.style.cssText = `
    display: none;
    position: fixed;
    width: auto;
    max-height: 300px;
    overflow: hidden;
    background-color: #1E293B;
    border: 1px solid #475569;
    border-radius: 10px;
    padding: 8px;
    z-index: 100000;
    box-shadow: 0 12px 30px rgba(0,0,0,0.5);
    box-sizing: border-box;
    color: #F1F5F9;
    overscroll-behavior: contain;
    flex-direction: column;
    gap: 4px;
  `;

  // PINNED: "Semua Property" selalu terlihat di atas
  const pinned = document.createElement('div');
  pinned.id = 'propertyPickerPinned';

  pinned.style.cssText = `
    background-color: #1E293B;
    border-bottom: 1px solid #334155;
    padding-bottom: 4px;
    margin-bottom: 4px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    flex-shrink: 0;
  `;

  // SCROLL: daftar Property
  const list = document.createElement('div');
  list.id = 'propertyPickerList';

  list.style.cssText = `
    max-height: 240px;
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    gap: 4px;
    background-color: #1E293B;
    scrollbar-width: none;
    -ms-overflow-style: none;
  `;

  list.addEventListener('wheel', function(e) {
    e.stopPropagation();
  }, { passive: true });

  const scrollbarStyle = document.createElement('style');
  scrollbarStyle.textContent = `
    #propertyPickerList::-webkit-scrollbar {
      display: none;
      width: 0;
    }
  `;
  document.head.appendChild(scrollbarStyle);

  dropdown.appendChild(pinned);
  dropdown.appendChild(list);
  document.body.appendChild(dropdown);

  document.addEventListener('click', function(event) {
    const propertyTrigger = document.getElementById('filterPropertyTrigger');

    if (
      !dropdown.contains(event.target) &&
      (!propertyTrigger || !propertyTrigger.contains(event.target))
    ) {
      closePropertyDropdown();
    }
  });

  window.addEventListener('resize', closePropertyDropdown);
}

function closePropertyDropdown() {
  const dropdown = document.getElementById('propertyPickerDropdown');
  if (dropdown) dropdown.style.display = 'none';
}

function updatePropertyTriggerLabel() {
  const select = document.getElementById('filterProperty');
  const label = document.getElementById('filterPropertyLabel');

  if (!select || !label) return;

  const selected = select.options[select.selectedIndex];
  label.textContent = selected ? selected.textContent : 'Semua Properti';
}

function openPropertyDropdown() {
  createPropertyDropdown();
  closeUnitDropdown();

  const dropdown = document.getElementById('propertyPickerDropdown');
  const pinned = document.getElementById('propertyPickerPinned');
  const list = document.getElementById('propertyPickerList');
  const select = document.getElementById('filterProperty');
  const trigger = document.getElementById('filterPropertyTrigger');

  if (!dropdown || !pinned || !list || !select || !trigger) return;

  const rect = trigger.getBoundingClientRect();

  const dropdownWidth = rect.width;
  let left = rect.left;
  let top = rect.bottom + 8;

  if (left + dropdownWidth > window.innerWidth - 10) {
    left = window.innerWidth - dropdownWidth - 10;
  }

  left = Math.max(10, left);

  dropdown.style.width = dropdownWidth + 'px';
  dropdown.style.left = left + 'px';
  dropdown.style.top = top + 'px';

  pinned.innerHTML = '';
  list.innerHTML = '';

  function addOptionTo(container, label, value) {
    const isSelected = select.value === value;

    const button = document.createElement('button');

    button.type = 'button';
    button.textContent = (isSelected ? '▸ ' : '') + label;
    button.setAttribute('aria-selected', String(isSelected));

    button.style.cssText = `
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

    button.addEventListener('mouseenter', function() {
      button.style.backgroundColor = '#334155';
    });

    button.addEventListener('mouseleave', function() {
      button.style.backgroundColor =
        select.value === value ? '#334155' : '#1E293B';
    });

    button.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();

      select.value = value;
      updatePropertyTriggerLabel();
      closePropertyDropdown();

      select.dispatchEvent(new Event('change', {
        bubbles: true
      }));

      // Hanya Property tertentu yang otomatis membuka dropdown Unit.
      if (value !== '') {
        setTimeout(function() {
          openUnitDropdown(currentUnitOptions);
        }, 0);
      }
    });

    container.appendChild(button);
  }

  // PINNED: "Semua Property"
  addOptionTo(pinned, 'Semua Property', '');

  // SCROLL: daftar Property
  allProperties.forEach(function(p) {
    addOptionTo(list, p.name, String(p.id));
  });

  dropdown.style.display = 'flex';

  const actualHeight = dropdown.getBoundingClientRect().height;

  if (top + actualHeight > window.innerHeight - 10) {
    top = rect.top - actualHeight - 8;
  }

  dropdown.style.top = Math.max(10, top) + 'px';
}

// =========================================
// PROPERTY TRIGGER
// POSISI MENGIKUTI SELECT ASLI
// =========================================
function enhancePropertySelect() {
  const select = document.getElementById('filterProperty');

  if (!select || document.getElementById('filterPropertyTrigger')) return;

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.id = 'filterPropertyTrigger';
  trigger.className = select.className;

  trigger.style.cssText = select.style.cssText;

  const computed = window.getComputedStyle(select);

  trigger.style.width = computed.width;
  trigger.style.height = computed.height;
  trigger.style.boxSizing = computed.boxSizing;
  trigger.style.textAlign = computed.textAlign;
  trigger.style.font = computed.font;
  trigger.style.color = computed.color;
  trigger.style.backgroundColor = computed.backgroundColor;
  trigger.style.border = computed.border;
  trigger.style.borderRadius = computed.borderRadius;
  trigger.style.padding = computed.padding;
  trigger.style.cursor = 'pointer';

  const label = document.createElement('span');
  label.id = 'filterPropertyLabel';
  label.style.cssText = `
    display: block;
    width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: left;
  `;

  trigger.appendChild(label);
  select.parentNode.insertBefore(trigger, select);
  select.style.display = 'none';

  updatePropertyTriggerLabel();

  trigger.addEventListener('click', function(e) {
    e.preventDefault();
    e.stopPropagation();

    const dropdown = document.getElementById('propertyPickerDropdown');

    if (dropdown && dropdown.style.display === 'flex') {
      closePropertyDropdown();
      return;
    }

    closeUnitDropdown();
    openPropertyDropdown();
  });
}

// =========================================
// DROPDOWN UNIT (POPUP: PINNED + SCROLL)
// =========================================
function createUnitDropdown() {
  if (document.getElementById('unitPickerDropdown')) return;

  const dropdown = document.createElement('div');
  dropdown.id = 'unitPickerDropdown';

  dropdown.style.cssText = `
    display: none;
    position: fixed;
    width: auto;
    max-width: none;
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

  // PINNED: "Semua Unit" selalu terlihat di atas
  const pinned = document.createElement('div');
  pinned.id = 'unitPickerPinned';
  pinned.style.cssText = `
    background-color: #1E293B;
    border-bottom: 1px solid #334155;
    padding-bottom: 4px;
    margin-bottom: 4px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  `;

  // SCROLL: unit-unit (5 item terlihat)
  const list = document.createElement('div');
  list.id = 'unitPickerList';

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

  const scrollbarStyle = document.createElement('style');
  scrollbarStyle.textContent = `
    #unitPickerList::-webkit-scrollbar {
      display: none;
      width: 0;
    }
  `;
  document.head.appendChild(scrollbarStyle);

  dropdown.appendChild(pinned);
  dropdown.appendChild(list);
  document.body.appendChild(dropdown);

  document.addEventListener('click', function (event) {
    const propertyTrigger = document.getElementById('filterPropertyTrigger');
    const propertyDropdown = document.getElementById('propertyPickerDropdown');
    const unitSelect = document.getElementById('filterUnit');

    if (
      !dropdown.contains(event.target) &&
      !unitSelect.contains(event.target) &&
      (!propertyTrigger || !propertyTrigger.contains(event.target)) &&
      (!propertyDropdown || !propertyDropdown.contains(event.target))
    ) {
      closeUnitDropdown();
    }
  });

  window.addEventListener('resize', closeUnitDropdown);
}

function closeUnitDropdown() {
  const dropdown = document.getElementById('unitPickerDropdown');

  if (dropdown) {
    dropdown.style.display = 'none';
  }
}

function openUnitDropdown(units) {
  createUnitDropdown();

  const dropdown = document.getElementById('unitPickerDropdown');
  const list = document.getElementById('unitPickerList');
  const pinned = document.getElementById('unitPickerPinned');
  const unitSelect = document.getElementById('filterUnit');

  if (!dropdown || !list || !pinned || !unitSelect) return;

  units = units || [];

  const rect = unitSelect.getBoundingClientRect();
  const dropdownWidth = rect.width;

  let left = rect.left;
  let top = rect.bottom + 8;

  if (left + dropdownWidth > window.innerWidth - 10) {
    left = window.innerWidth - dropdownWidth - 10;
  }

  left = Math.max(10, left);

  dropdown.style.width = dropdownWidth + 'px';
  dropdown.style.left = left + 'px';
  dropdown.style.top = top + 'px';

  pinned.innerHTML = '';
  list.innerHTML = '';

  function addOptionTo(container, label, value) {
    const isSelected = unitSelect.value === value;

    const button = document.createElement('button');

    button.type = 'button';
    button.textContent = (isSelected ? '▸ ' : '') + label;
    button.setAttribute('aria-selected', String(isSelected));

    button.style.cssText = `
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

    button.addEventListener('mouseenter', function () {
      button.style.backgroundColor = '#334155';
    });

    button.addEventListener('mouseleave', function () {
      button.style.backgroundColor =
        unitSelect.value === value ? '#334155' : '#1E293B';
    });

    button.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();

      unitSelect.value = value;
      closeUnitDropdown();
      currentPage = 1;
      renderList();
    });

    container.appendChild(button);
  }

  // PINNED: "Semua Unit"
  addOptionTo(pinned, 'Semua Unit', '');

  // SCROLL: unit-unit
  units.forEach(function (u) {
    addOptionTo(list, 'Unit ' + u.name, String(u.id));
  });

  dropdown.style.display = 'block';

  const actualHeight = dropdown.getBoundingClientRect().height;

  if (top + actualHeight > window.innerHeight - 10) {
    top = Math.max(10, window.innerHeight - actualHeight - 10);
    dropdown.style.top = top + 'px';
  }
}

// =========================================
// LOAD FILTERS
// =========================================
async function loadFilters() {
  try {
    const props = await apiFetch('/api/properties');
    allProperties = props.data || [];

    // Hanya properti yang boleh diakses.
    const allowedPropIds = allProperties.map(p => String(p.id));

    const selectProp = document.getElementById('filterProperty');

    allProperties.forEach(function (p) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      selectProp.appendChild(opt);
    });

    const units = await apiFetch('/api/units');

    // Filter unit berdasarkan properti yang boleh diakses.
    allUnits = (units.data || []).filter(function (u) {
      return allowedPropIds.includes(String(u.propertyId));
    });

    // Buat trigger Property dengan struktur seperti Availability.
    enhancePropertySelect();
    createPropertyDropdown();
    createUnitDropdown();

    selectProp.addEventListener('change', function () {
      currentPage = 1;
      updatePropertyTriggerLabel();
      closePropertyDropdown();
      updateUnitOptions();
      renderList();
    });

    const unitSelect = document.getElementById('filterUnit');

    // Cegah dropdown bawaan browser muncul.
    unitSelect.addEventListener('pointerdown', function (event) {
      event.preventDefault();
      event.stopPropagation();

      closePropertyDropdown();
      openUnitDropdown(currentUnitOptions);
    });

    unitSelect.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();

      openUnitDropdown(currentUnitOptions);
    });

    unitSelect.addEventListener('change', function () {
      currentPage = 1;
      renderList();
    });

    currentUnitOptions = allUnits;
    updatePropertyTriggerLabel();

  } catch (err) {
    console.error('loadFilters:', err);
  }
}

// =========================================
// UPDATE UNIT OPTIONS
// =========================================
window.updateUnitOptions = function (showDropdown = true) {
  const propId = document.getElementById('filterProperty').value;
  const unitSelect = document.getElementById('filterUnit');

  unitSelect.innerHTML = '<option value="">Semua Unit</option>';

  const filtered = propId
    ? allUnits.filter(function (u) {
        return String(u.propertyId) === propId;
      })
    : allUnits;

  filtered.forEach(function (u) {
    const opt = document.createElement('option');
    opt.value = u.id;
    opt.textContent = 'Unit ' + u.name;
    unitSelect.appendChild(opt);
  });

  unitSelect.value = '';
  currentUnitOptions = filtered;

  if (showDropdown && propId) {
    openUnitDropdown(filtered);
  } else {
    closeUnitDropdown();
  }
};

// =========================================
// LOAD BOOKINGS
// =========================================
async function loadBookings() {
  try {
    const res = await apiFetch('/api/bookings');
    allBookings = res.data || [];
    renderList();
  } catch (err) {
    console.error(err);
  }
}

function formatDate(dateStr) {
  if (!dateStr) return '-';

  const d = new Date(dateStr);

  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function hitungMalam(checkIn, checkOut) {
  const ci = new Date(checkIn);
  const co = new Date(checkOut);

  const diff = Math.round((co - ci) / (1000 * 60 * 60 * 24));

  return diff > 0 ? diff : 0;
}

// =========================================
// RENDER LIST
// =========================================
function renderList() {
  const filterProp = document.getElementById('filterProperty').value;
  const filterUnit = document.getElementById('filterUnit').value;
  const container = document.getElementById('checkinList');
  const summaryBadge = document.getElementById('summaryBadge');

  const list = allBookings.filter(function (b) {
    if (b.checkIn.slice(0, 10) !== todayStr) return false;
    if (b.status === 'cancelled') return false;

    if (filterProp) {
      const unit = allUnits.find(u => u.id === b.unitId);

      if (!unit || String(unit.propertyId) !== filterProp) return false;
    }

    if (filterUnit && String(b.unitId) !== filterUnit) return false;

    return true;
  });

  list.sort((a, b) =>
    (a.unit && a.unit.name || '').localeCompare(b.unit && b.unit.name || '')
  );

  summaryBadge.innerHTML =
    '<span class="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-2"></span>Total: ' +
    list.length + ' tamu';

  if (list.length === 0) {
    container.innerHTML =
      '<div class="col-span-full bg-[#1E293B] border border-[#334155] rounded-lg p-16 text-center">' +
        '<svg class="w-16 h-16 mx-auto mb-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>' +
        '<p class="text-slate-400 font-semibold">Belum ada tamu yang check-in hari ini</p>' +
        '<p class="text-xs text-slate-600 mt-1">' +
          (filterProp || filterUnit
            ? 'Coba pilih "Semua Properti" atau "Semua Unit"'
            : 'Semua properti sudah kosong untuk hari ini') +
        '</p>' +
      '</div>';

    renderPagination(1);
    return;
  }

  // === LOGIKA PAGINATION ===
  const totalPages = Math.ceil(list.length / itemsPerPage);

  if (currentPage > totalPages) currentPage = totalPages;
  if (currentPage < 1) currentPage = 1;

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedList = list.slice(startIndex, endIndex);

  container.innerHTML = paginatedList.map(function (b) {
    const color = OTA_COLORS[b.source] || OTA_COLORS.manual;
    const unitName = (b.unit && b.unit.name) || '-';
    const guest = b.guestName || 'Tamu ' + color.label;
    const nights = hitungMalam(b.checkIn, b.checkOut);
    const ci = formatDate(b.checkIn);
    const co = formatDate(b.checkOut);

    let statusText = 'CHECK IN';

    if (b.status === 'checked_in') statusText = 'CHECKED IN';
    else if (b.status === 'checked_out') statusText = 'CHECKED OUT';

    return '<div class="checkin-card bg-[#1E293B] border-2 border-blue-500 rounded-xl shadow-lg p-3 flex flex-col overflow-hidden" ' +
      'style="box-sizing:border-box; height:192px; min-height:192px; max-height:192px; justify-content:flex-start;">' +

      // HEADER
      '<div class="flex items-center justify-between" style="margin-bottom:8px; gap:6px;">' +
        '<div class="flex items-center gap-2 min-w-0">' +
          '<div class="w-6 h-6 rounded-full flex items-center justify-center text-white font-bold text-[9px] shrink-0" style="background:' + color.bg + '">' + color.label.substring(0, 2) + '</div>' +
          '<span class="font-extrabold text-sm tracking-wide truncate" style="color: ' + color.bg + ' !important;">' + color.label + '</span>' +
        '</div>' +
        '<div class="text-blue-900 bg-white font-bold text-[10px] px-2 py-1 rounded shadow-sm truncate max-w-[120px]">' + unitName + '</div>' +
      '</div>' +

      // BODY DETAIL
      '<div class="flex flex-col gap-1">' +
        '<div class="flex justify-between text-xs text-gray-300"><span>Guest</span><span class="font-bold text-white truncate max-w-[110px]">' + guest + '</span></div>' +
        '<div class="flex justify-between text-xs text-gray-300"><span>Night</span><span class="font-bold text-white">' + nights + ' malam</span></div>' +
        '<div class="flex justify-between text-xs"><span style="color: #10B981 !important; font-weight: bold;">Check In</span><span style="color: #10B981 !important; font-weight: bold;">' + ci + '</span></div>' +
        '<div class="flex justify-between text-xs"><span style="color: #F43F5E !important; font-weight: bold;">Check Out</span><span style="color: #F43F5E !important; font-weight: bold;">' + co + '</span></div>' +
      '</div>' +

      // FOOTER STATUS
      '<div style="margin-top:auto; border-top:2px solid #64748B; padding-top:6px;">' +
        '<div class="text-blue-400 text-[10px] font-semibold" style="margin-bottom:2px;">Status</div>' +
        '<div style="display:flex; align-items:center; justify-content:space-between; width:100%; height:18px; min-height:18px; line-height:18px; box-sizing:border-box; flex-wrap:nowrap;">' +
          '<span class="text-blue-500 font-bold text-xs uppercase">' + statusText + '</span>' +
        '</div>' +
      '</div>' +

    '</div>';
  }).join('');

  renderPagination(totalPages || 1);
}

// =========================================
// PAGINATION
// =========================================
function renderPagination(totalPages) {
  const listContainer = document.getElementById('checkinList');
  let paginationContainer = document.getElementById('paginationContainer');

  if (!paginationContainer) {
    paginationContainer = document.createElement('div');
    paginationContainer.id = 'paginationContainer';
    listContainer.parentNode.insertBefore(
      paginationContainer,
      listContainer.nextSibling
    );
  }

  const pages = Math.max(1, totalPages);
  let html = '';

  // PREV
  const prevDisabled = currentPage === 1;

  html += `<button type="button" onclick="changePage(${currentPage - 1})" ${prevDisabled ? 'disabled' : ''} class="px-2 py-1 text-xs text-slate-400 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed">Prev</button>`;

  // NOMOR HALAMAN
  const maxVisible = 3;
  let startPage = Math.max(1, currentPage - 1);
  let endPage = Math.min(pages, startPage + maxVisible - 1);

  if (endPage - startPage + 1 < maxVisible) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  for (let i = startPage; i <= endPage; i++) {
    const isActive = currentPage === i;

    const btnClass = isActive
      ? 'text-blue-400 font-bold'
      : 'text-slate-400 hover:text-white';

    html += `<button type="button" onclick="changePage(${i})" class="w-6 h-6 flex items-center justify-center text-xs transition ${btnClass}">${i}</button>`;
  }

  // NEXT
  const nextDisabled = currentPage === pages;

  html += `<button type="button" onclick="changePage(${currentPage + 1})" ${nextDisabled ? 'disabled' : ''} class="px-2 py-1 text-xs text-slate-400 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed">Next</button>`;

  paginationContainer.innerHTML = html;
}

window.changePage = function (page) {
  currentPage = page;
  renderList();
};

// =========================================
// INIT
// =========================================
async function init() {
  await loadFilters();
  await loadBookings();
}

init();