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
let datePicker = null;

const now = new Date();
const year = now.getFullYear();

const todayStr =
  now.getFullYear() + '-' +
  String(now.getMonth() + 1).padStart(2, '0') + '-' +
  String(now.getDate()).padStart(2, '0');

document.getElementById('monthTitle').textContent = 'Jadwal Tahun ' + year;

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

window.addEventListener('resize', function() {
  const oldItemsPerPage = itemsPerPage;

  updateItemsPerPage();

  if (oldItemsPerPage !== itemsPerPage) {
    currentPage = 1;
    renderList();
  }
});

// =========================================
// INJEKSI CSS PAGINATION + FIX BOX JADWAL TAHUN
// =========================================

if (!document.getElementById('pagination-css-fix')) {
  const style = document.createElement('style');
  style.id = 'pagination-css-fix';

  style.innerHTML = `
    /* Hilangkan garis scrollbar global */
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

    #bookingList {
      align-items: start !important;
    }

    #bookingList > .booking-card {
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

      #bookingList > .booking-card {
        height: 192px !important;
        min-height: 192px !important;
        max-height: 192px !important;
      }
    }
  `;

  document.head.appendChild(style);
}

// =========================================
// FUNGSI TANGGAL
// =========================================

function getLocalDateStr(dateStr) {
  if (!dateStr) return '';

  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');

  return `${y}-${m}-${day}`;
}

// =========================================
// LOAD FILTER PROPERTY DAN UNIT
// =========================================

async function loadFilters() {
  try {
    const props = await apiFetch('/api/properties');
    allProperties = props.data || [];

    const allowedPropIds = allProperties.map(function(p) {
      return String(p.id);
    });

    const propSelect = document.getElementById('filterProperty');

    propSelect.innerHTML = '<option value="">Semua Property</option>';

    allProperties.forEach(function(p) {
      const opt = document.createElement('option');

      opt.value = p.id;
      opt.textContent = p.name;

      propSelect.appendChild(opt);
    });

    const units = await apiFetch('/api/units');

    allUnits = (units.data || []).filter(function(u) {
      return allowedPropIds.includes(String(u.propertyId));
    });

    // Buat popup Property dan Unit
    createPropertyDropdown();
    createUnitDropdown();

    // Klik kolom Property untuk membuka popup custom
    propSelect.addEventListener('pointerdown', function(event) {
      event.preventDefault();
      event.stopPropagation();

      closeUnitDropdown();
      openPropertyDropdown();
    });

    // Mencegah popup terbuka dua kali pada event click
    propSelect.addEventListener('click', function(event) {
      event.preventDefault();
      event.stopPropagation();
    });

    // Klik kolom Unit untuk membuka popup custom
    const unitSelect = document.getElementById('filterUnit');

    unitSelect.addEventListener('pointerdown', function(event) {
      event.preventDefault();
      event.stopPropagation();

      closePropertyDropdown();

      const propId = propSelect.value;

      const filtered = propId
        ? allUnits.filter(function(u) {
            return String(u.propertyId) === propId;
          })
        : allUnits;

      openUnitDropdown(filtered);
    });

    // Mencegah popup Unit terbuka dua kali pada event click
    unitSelect.addEventListener('click', function(event) {
      event.preventDefault();
      event.stopPropagation();
    });

  } catch (err) {
    console.error('Gagal load filter:', err);
  }
}

// =========================================
// DROPDOWN PROPERTY
// POPUP: PINNED + SCROLL 5 ITEM
// =========================================

function createPropertyDropdown() {
  if (document.getElementById('propertyPickerDropdown')) return;

  const dropdown = document.createElement('div');
  dropdown.id = 'propertyPickerDropdown';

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

  // PINNED: Semua Property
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
  `;

  list.style.scrollbarWidth = 'none';
  list.style.msOverflowStyle = 'none';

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
    const propertySelect = document.getElementById('filterProperty');

    if (
      !dropdown.contains(event.target) &&
      !propertySelect.contains(event.target)
    ) {
      closePropertyDropdown();
    }
  });

  window.addEventListener('resize', closePropertyDropdown);
}

function closePropertyDropdown() {
  const dropdown = document.getElementById('propertyPickerDropdown');

  if (dropdown) {
    dropdown.style.display = 'none';
  }
}

function openPropertyDropdown() {
  createPropertyDropdown();

  const dropdown = document.getElementById('propertyPickerDropdown');
  const list = document.getElementById('propertyPickerList');
  const pinned = document.getElementById('propertyPickerPinned');
  const propSelect = document.getElementById('filterProperty');

  const rect = propSelect.getBoundingClientRect();
  const dropdownWidth = rect.width;

  let left = rect.left;
  let top = rect.bottom + 8;

  if (left + dropdownWidth > window.innerWidth - 10) {
    left = window.innerWidth - dropdownWidth - 10;
  }

  left = Math.max(10, left);

  pinned.innerHTML = '';
  list.innerHTML = '';

  function addOptionTo(container, label, value) {
    const isSelected = propSelect.value === value;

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
        propSelect.value === value ? '#334155' : '#1E293B';
    });

    button.addEventListener('click', function() {
      propSelect.value = value;

      closePropertyDropdown();

      // Perbarui daftar Unit tanpa langsung membuka popup
      window.updateUnitFilter(false);

      // Jika Property dipilih, langsung buka popup Unit
      if (value !== '') {
        const filteredUnits = allUnits.filter(function(u) {
          return String(u.propertyId) === String(value);
        });

        setTimeout(function() {
          openUnitDropdown(filteredUnits);
        }, 100);
      }

      propSelect.dispatchEvent(
        new Event('change', { bubbles: true })
      );
    });

    container.appendChild(button);
  }

  // PINNED: Semua Property
  addOptionTo(pinned, 'Semua Property', '');

  // SCROLL: daftar Property
  allProperties.forEach(function(p) {
    addOptionTo(list, p.name, String(p.id));
  });

  dropdown.style.width = dropdownWidth + 'px';
  dropdown.style.left = left + 'px';

  // Tampilkan sementara untuk menghitung tinggi popup sebenarnya
  dropdown.style.top = top + 'px';
  dropdown.style.display = 'block';

  const dropdownHeight = dropdown.getBoundingClientRect().height;

  if (top + dropdownHeight > window.innerHeight - 10) {
    top = window.innerHeight - dropdownHeight - 10;
  }

  top = Math.max(10, top);

  dropdown.style.top = top + 'px';
}

// =========================================
// DROPDOWN UNIT
// POPUP: PINNED + SCROLL 5 ITEM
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

  // PINNED: Semua Unit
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

  // SCROLL: daftar Unit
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

  document.addEventListener('click', function(event) {
    const unitSelect = document.getElementById('filterUnit');

    if (
      !dropdown.contains(event.target) &&
      !unitSelect.contains(event.target)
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

  const rect = unitSelect.getBoundingClientRect();
  const dropdownWidth = rect.width;

  let left = rect.left;
  let top = rect.bottom + 8;

  if (left + dropdownWidth > window.innerWidth - 10) {
    left = window.innerWidth - dropdownWidth - 10;
  }

  left = Math.max(10, left);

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

    button.addEventListener('mouseenter', function() {
      button.style.backgroundColor = '#334155';
    });

    button.addEventListener('mouseleave', function() {
      button.style.backgroundColor =
        unitSelect.value === value ? '#334155' : '#1E293B';
    });

    button.addEventListener('click', function() {
      unitSelect.value = value;

      closeUnitDropdown();
      filterBookings();
    });

    container.appendChild(button);
  }

  // PINNED: Semua Unit
  addOptionTo(pinned, 'Semua Unit', '');

  // SCROLL: daftar Unit
  units.forEach(function(u) {
    addOptionTo(list, 'Unit ' + u.name, String(u.id));
  });

  dropdown.style.width = dropdownWidth + 'px';
  dropdown.style.left = left + 'px';

  // Tampilkan sementara untuk menghitung tinggi popup sebenarnya
  dropdown.style.top = top + 'px';
  dropdown.style.display = 'block';

  const dropdownHeight = dropdown.getBoundingClientRect().height;

  if (top + dropdownHeight > window.innerHeight - 10) {
    top = window.innerHeight - dropdownHeight - 10;
  }

  top = Math.max(10, top);

  dropdown.style.top = top + 'px';
}

// =========================================
// UPDATE FILTER UNIT
// =========================================

window.updateUnitFilter = function(showDropdown = true) {
  const propId = document.getElementById('filterProperty').value;
  const unitSelect = document.getElementById('filterUnit');

  unitSelect.innerHTML = '<option value="">Semua Unit</option>';

  const filtered = propId
    ? allUnits.filter(function(u) {
        return String(u.propertyId) === propId;
      })
    : allUnits;

  filtered.forEach(function(u) {
    const opt = document.createElement('option');

    opt.value = u.id;
    opt.textContent = 'Unit ' + u.name;

    unitSelect.appendChild(opt);
  });

  unitSelect.value = '';

  if (showDropdown && propId) {
    openUnitDropdown(filtered);
  } else {
    closeUnitDropdown();
  }

  currentPage = 1;
  filterBookings();
};

window.filterBookings = function() {
  currentPage = 1;
  renderList();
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

// =========================================
// FORMAT TANGGAL DAN MALAM
// =========================================

function formatDate(dateStr) {
  if (!dateStr) return '-';

  const d = new Date(dateStr);

  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).replace(/\//g, '-');
}

function hitungMalam(checkIn, checkOut) {
  const ci = new Date(checkIn);
  const co = new Date(checkOut);

  const diff = Math.round(
    (co - ci) / (1000 * 60 * 60 * 24)
  );

  return diff > 0 ? diff : 0;
}

// =========================================
// RENDER BOOKING LIST
// =========================================

function renderList() {
  const filterProp = document.getElementById('filterProperty').value;
  const filterUnit = document.getElementById('filterUnit').value;

  let startFilter = year + '-01-01';
  let endFilter = year + '-12-31';

  if (datePicker && datePicker.selectedDates.length > 0) {
    startFilter = datePicker.formatDate(
      datePicker.selectedDates[0],
      'Y-m-d'
    );

    if (datePicker.selectedDates.length > 1) {
      endFilter = datePicker.formatDate(
        datePicker.selectedDates[1],
        'Y-m-d'
      );
    } else {
      endFilter = startFilter;
    }
  }

  const container = document.getElementById('bookingList');
  const summaryBadge = document.getElementById('summaryBadge');

  const list = allBookings.filter(function(b) {
    const bStart = getLocalDateStr(b.checkIn);
    const bEnd = getLocalDateStr(b.checkOut);

    const inDateRange =
      (bStart <= endFilter) && (bEnd >= startFilter);

    const matchProp = !filterProp ||
      (b.unit && String(b.unit.propertyId) === filterProp);

    const matchUnit = !filterUnit ||
      String(b.unitId) === filterUnit;

    return (
      b.status !== 'cancelled' &&
      inDateRange &&
      matchProp &&
      matchUnit
    );
  });

  list.sort(function(a, b) {
    return new Date(a.checkIn) - new Date(b.checkIn);
  });

  summaryBadge.innerHTML =
    '<span class="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-2"></span>Total: ' +
    list.length +
    ' booking';

  if (list.length === 0) {
    container.innerHTML =
      '<div class="col-span-full bg-[#1E293B] rounded-lg p-10 text-center text-slate-500 font-semibold border border-[#334155]">Tidak ada booking yang sesuai filter.</div>';

    renderPagination(1);
    return;
  }

  // === LOGIKA PAGINATION ===
  const totalPages = Math.ceil(list.length / itemsPerPage);

  if (currentPage > totalPages) {
    currentPage = totalPages;
  }

  if (currentPage < 1) {
    currentPage = 1;
  }

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;

  const paginatedList = list.slice(startIndex, endIndex);

  container.innerHTML = paginatedList.map(function(b) {
    const color = OTA_COLORS[b.source] || OTA_COLORS.manual;
    const unitName = (b.unit && b.unit.name) || '-';

    const nights = hitungMalam(b.checkIn, b.checkOut);
    const ci = formatDate(b.checkIn);
    const co = formatDate(b.checkOut);

    const ciStr = getLocalDateStr(b.checkIn);

    let statusText = 'BOOKED';

    if (b.status === 'checked_in') {
      statusText = 'CHECK-IN';
    } else if (b.status === 'checked_out') {
      statusText = 'CHECK-OUT';
    } else if (ciStr > todayStr) {
      statusText = 'NEW';
    }

    return '<div class="booking-card bg-[#1E293B] border-2 border-blue-500 rounded-xl shadow-lg p-3 flex flex-col overflow-hidden" ' +
      'style="box-sizing:border-box; height:192px; min-height:192px; max-height:192px; justify-content:flex-start;">' +

      // HEADER
      '<div class="flex items-center justify-between" style="margin-bottom:8px; gap:6px;">' +
        '<div class="flex items-center gap-2 min-w-0">' +
          '<div class="w-6 h-6 rounded-full flex items-center justify-center text-white font-bold text-[9px] shrink-0" style="background:' + color.bg + '">' +
            color.label.substring(0, 2) +
          '</div>' +
          '<span class="font-extrabold text-sm tracking-wide truncate" style="color: ' + color.bg + ' !important;">' +
            color.label +
          '</span>' +
        '</div>' +
        '<div class="text-blue-900 bg-white font-bold text-[10px] px-2 py-1 rounded shadow-sm truncate max-w-[120px]">' +
          unitName +
        '</div>' +
      '</div>' +

      // BODY DETAIL
      '<div class="flex flex-col gap-1">' +
        '<div class="flex justify-between text-xs text-gray-300">' +
          '<span>Guest</span>' +
          '<span class="font-bold text-white truncate max-w-[110px]">' +
            (b.guestName ? b.guestName : '-') +
          '</span>' +
        '</div>' +

        '<div class="flex justify-between text-xs text-gray-300">' +
          '<span>Night</span>' +
          '<span class="font-bold text-white">' + nights + '</span>' +
        '</div>' +

        '<div class="flex justify-between text-xs">' +
          '<span style="color: #10B981 !important; font-weight: bold;">Check In</span>' +
          '<span style="color: #10B981 !important; font-weight: bold;">' + ci + '</span>' +
        '</div>' +

        '<div class="flex justify-between text-xs">' +
          '<span style="color: #F43F5E !important; font-weight: bold;">Check Out</span>' +
          '<span style="color: #F43F5E !important; font-weight: bold;">' + co + '</span>' +
        '</div>' +
      '</div>' +

      // FOOTER STATUS
      '<div style="margin-top:auto; border-top:2px solid #64748B; padding-top:6px;">' +
        '<div class="text-blue-400 text-[10px] font-semibold" style="margin-bottom:2px;">Status</div>' +
        '<div style="display:flex; align-items:center; justify-content:space-between; width:100%; height:18px; min-height:18px; line-height:18px; box-sizing:border-box; flex-wrap:nowrap;">' +
          '<span class="text-blue-500 font-bold text-xs uppercase">' +
            statusText +
          '</span>' +
        '</div>' +
      '</div>' +

    '</div>';
  }).join('');

  renderPagination(totalPages || 1);
}

// =========================================
// FUNGSI PAGINATION
// =========================================

function renderPagination(totalPages) {
  const listContainer = document.getElementById('bookingList');

  let paginationContainer =
    document.getElementById('paginationContainer');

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

  html +=
    `<button type="button" onclick="changePage(${currentPage - 1})" ${prevDisabled ? 'disabled' : ''} class="px-2 py-1 text-xs text-slate-400 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed">Prev</button>`;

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

    html +=
      `<button type="button" onclick="changePage(${i})" class="w-6 h-6 flex items-center justify-center text-xs transition ${btnClass}">${i}</button>`;
  }

  // NEXT
  const nextDisabled = currentPage === pages;

  html +=
    `<button type="button" onclick="changePage(${currentPage + 1})" ${nextDisabled ? 'disabled' : ''} class="px-2 py-1 text-xs text-slate-400 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed">Next</button>`;

  paginationContainer.innerHTML = html;
}

window.changePage = function(page) {
  currentPage = page;
  renderList();
};

// =========================================
// DATE PICKER
// =========================================

function initDatePicker() {
  if (typeof flatpickr !== 'undefined') {
    const currentYear = new Date().getFullYear();

    const startOfYear = new Date(currentYear, 0, 1);
    const endOfYear = new Date(currentYear, 11, 31);

    datePicker = flatpickr('#dateRangePicker', {
      mode: 'range',
      dateFormat: 'Y-m-d',
      altInput: true,
      altFormat: 'd/m/Y',
      locale: 'id',

      onChange: function() {
        currentPage = 1;
        renderList();
      }
    });

    datePicker.setDate(
      [startOfYear, endOfYear],
      true
    );
  }
}

window.resetDateFilter = function() {
  if (datePicker) {
    const currentYear = new Date().getFullYear();

    const startOfYear = new Date(currentYear, 0, 1);
    const endOfYear = new Date(currentYear, 11, 31);

    datePicker.setDate(
      [startOfYear, endOfYear],
      true
    );
  }
};

// =========================================
// JALANKAN
// =========================================

async function init() {
  await loadFilters();
  initDatePicker();
  await loadBookings();
}

init();