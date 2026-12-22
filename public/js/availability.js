
if (!requireAuth()) throw new Error('Not logged in');

let allUnits = [];
let allProperties = [];
let allBookings = [];
let allBlocks = [];
let datePicker = null;
let currentUnitOptions = [];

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
// INJEKSI CSS PAGINATION
// =========================================
if (!document.getElementById('pagination-css-fix')) {
  const style = document.createElement('style');
  style.id = 'pagination-css-fix';
  style.innerHTML = `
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

    @media (max-width: 768px) {
      main {
        padding-bottom: 70px !important;
      }

      #paginationContainer {
        right: 20px !important;
        bottom: 15px !important;
        z-index: 0 !important;
      }
    }

    #propertyPickerList::-webkit-scrollbar,
    #unitPickerList::-webkit-scrollbar {
      display: none;
      width: 0;
    }
  `;
  document.head.appendChild(style);
}

// =========================================
// TANGGAL
// =========================================
function getLocalDateStr(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const todayStr = getLocalDateStr(new Date());

// =========================================
// PROPERTY DROPDOWN
// =========================================
function createPropertyDropdown() {
  if (document.getElementById('propertyPickerDropdown')) return;

  const dropdown = document.createElement('div');
  dropdown.id = 'propertyPickerDropdown';

  dropdown.style.cssText = `
    display: none;
    position: fixed;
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
  `;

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

  dropdown.appendChild(pinned);
  dropdown.appendChild(list);
  document.body.appendChild(dropdown);

  // Klik di luar hanya menutup Property Dropdown.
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
  label.textContent = selected ? selected.textContent : 'Pilih Property';
}

function openPropertyDropdown() {
  createPropertyDropdown();
  closeUnitDropdown();

  const dropdown = document.getElementById('propertyPickerDropdown');
  const list = document.getElementById('propertyPickerList');
  const pinned = document.getElementById('propertyPickerPinned');
  const select = document.getElementById('filterProperty');
  const trigger = document.getElementById('filterPropertyTrigger');

  if (!dropdown || !list || !pinned || !select || !trigger) return;

  const rect = trigger.getBoundingClientRect();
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

      if (value !== '') {
        setTimeout(function() {
          openUnitDropdown(currentUnitOptions);
        }, 0);
      }
    });

    container.appendChild(button);
  }

  // Semua Property selalu terlihat di bagian atas.
  addOptionTo(pinned, 'Semua Property', '');

  // Daftar Property yang bisa di-scroll.
  allProperties.forEach(function(p) {
    addOptionTo(list, p.name, String(p.id));
  });

  dropdown.style.width = dropdownWidth + 'px';
  dropdown.style.left = left + 'px';
  dropdown.style.display = 'flex';

  const actualHeight = dropdown.offsetHeight;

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

  // Pertahankan ukuran dan styling asli kolom.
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

  // Select asli tetap dipakai oleh logika filter.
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
// LOAD DATA
// =========================================
async function loadData() {
  try {
    const props = await apiFetch('/api/properties');
    allProperties = props.data || [];

    const propSelect = document.getElementById('filterProperty');

    const allowedPropIds = allProperties.map(function(p) {
      return String(p.id);
    });

    allProperties.forEach(function(p) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      propSelect.appendChild(opt);
    });

    // 2. Ambil data unit
    const units = await apiFetch('/api/units');

    allUnits = (units.data || []).filter(function(u) {
      return allowedPropIds.includes(String(u.propertyId));
    });

    // Isi pilihan Unit awal dengan semua unit.
    currentUnitOptions = allUnits;

    // 3. Ambil data booking
    const bookings = await apiFetch('/api/bookings');
    allBookings = bookings.data || [];

    // 4. Ambil blocked dates
    try {
      const blocks = await apiFetch('/api/blocks');
      allBlocks = blocks.data || [];
    } catch(e) {
      allBlocks = [];
    }

    enhancePropertySelect();

    propSelect.addEventListener('change', function() {
      currentPage = 1;
      updatePropertyTriggerLabel();
      closePropertyDropdown();
      updateUnitOptions();
      renderList();
    });

    const unitSelect = document.getElementById('filterUnit');

    // Cegah dropdown native browser.
    // Kolom Unit tetap pada posisi dan ukuran aslinya.
    unitSelect.addEventListener('pointerdown', function(e) {
      e.preventDefault();
      e.stopPropagation();

      closePropertyDropdown();
      openUnitDropdown(currentUnitOptions);
    });

    unitSelect.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
    });

    unitSelect.addEventListener('change', function() {
      currentPage = 1;
      renderList();
    });

    initDatePicker();
    renderList();

  } catch(err) {
    console.error('Gagal load data:', err);
    document.getElementById('availabilityList').innerHTML =
      '<div class="col-span-full text-center py-10 text-red-400 font-semibold">Gagal memuat data: ' +
      err.message + '</div>';
  }
}

// =========================================
// DROPDOWN UNIT
// TANPA JUDUL PILIH UNIT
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
    scrollbar-width: none;
    -ms-overflow-style: none;
  `;

  list.addEventListener('wheel', function(e) {
    e.stopPropagation();
  }, { passive: true });

  dropdown.appendChild(pinned);
  dropdown.appendChild(list);
  document.body.appendChild(dropdown);

  // Klik di luar menutup Unit Dropdown,
  // tetapi klik di Property Dropdown tidak ikut menutupnya.
  document.addEventListener('click', function(event) {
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
      currentPage = 1;
      renderList();
    });

    container.appendChild(button);
  }

  // Semua Unit selalu terlihat di atas.
  addOptionTo(pinned, 'Semua Unit', '');

  // Daftar unit yang bisa di-scroll.
  units.forEach(function(u) {
    addOptionTo(list, 'Unit ' + u.name, String(u.id));
  });

  dropdown.style.width = dropdownWidth + 'px';
  dropdown.style.left = left + 'px';

  dropdown.style.display = 'block';

  const actualHeight = dropdown.offsetHeight;

  if (top + actualHeight > window.innerHeight - 10) {
    top = rect.top - actualHeight - 8;
  }

  dropdown.style.top = Math.max(10, top) + 'px';
}

// =========================================
// UPDATE UNIT OPTIONS
// =========================================
function updateUnitOptions(showDropdown = false) {
  const propId = document.getElementById('filterProperty').value;
  const unitSelect = document.getElementById('filterUnit');

  unitSelect.innerHTML = '<option value="">Semua Unit</option>';

  const filtered = propId
    ? allUnits.filter(u => String(u.propertyId) === propId)
    : allUnits;

  currentUnitOptions = filtered;

  filtered.forEach(function(u) {
    const opt = document.createElement('option');
    opt.value = u.id;
    opt.textContent = 'Unit ' + u.name;
    unitSelect.appendChild(opt);
  });

  unitSelect.value = '';

  if (showDropdown) {
    openUnitDropdown(filtered);
  } else {
    closeUnitDropdown();
  }
}

// =========================================
// DATE PICKER
// =========================================
function initDatePicker() {
  if (typeof flatpickr !== 'undefined') {
    datePicker = flatpickr("#dateRangePicker", {
      mode: "range",
      dateFormat: "Y-m-d",
      altInput: true,
      altFormat: "d/m/Y",
      locale: "id",
      onChange: function() {
        currentPage = 1;
        renderList();
      }
    });

    datePicker.setDate([todayStr, todayStr]);
  } else {
    console.warn('Flatpickr tidak dimuat dari CDN');
    document.getElementById('dateRangePicker').value = todayStr;
  }
}

window.resetDateFilter = function() {
  if (datePicker) {
    datePicker.setDate([todayStr, todayStr], true);
  } else {
    renderList();
  }
};

// =========================================
// RENDER AVAILABILITY
// =========================================
function renderList() {
  const filterProp = document.getElementById('filterProperty').value;
  const filterUnit = document.getElementById('filterUnit').value;
  const container = document.getElementById('availabilityList');
  const summaryBadge = document.getElementById('summaryBadge');

  let startFilter = todayStr;
  let endFilter = todayStr;

  if (datePicker && datePicker.selectedDates.length > 0) {
    if (datePicker.selectedDates.length > 1) {
      startFilter = datePicker.formatDate(datePicker.selectedDates[0], "Y-m-d");
      endFilter = datePicker.formatDate(datePicker.selectedDates[1], "Y-m-d");
    } else {
      startFilter = datePicker.formatDate(datePicker.selectedDates[0], "Y-m-d");
      endFilter = startFilter;
    }
  }

  let filteredUnits = allUnits;

  if (filterProp) {
    filteredUnits = filteredUnits.filter(
      u => String(u.propertyId) === filterProp
    );
  }

  if (filterUnit) {
    filteredUnits = filteredUnits.filter(
      u => String(u.id) === filterUnit
    );
  }

  const availableUnits = filteredUnits.filter(function(unit) {

    const hasOverlappingBooking = allBookings.some(function(b) {
      if (b.status === 'cancelled' || b.unitId !== unit.id) return false;

      const bStart = getLocalDateStr(b.checkIn);
      const bEnd = getLocalDateStr(b.checkOut);

      return (bStart <= endFilter) && (bEnd > startFilter);
    });

    if (hasOverlappingBooking) return false;

    const hasOverlappingBlock = allBlocks.some(function(bl) {
      if (bl.unitId !== unit.id) return false;

      const bStart = getLocalDateStr(bl.startDate);
      const bEnd = getLocalDateStr(bl.endDate);

      return (bStart <= endFilter) && (bEnd > startFilter);
    });

    if (hasOverlappingBlock) return false;

    return true;
  });

  summaryBadge.innerHTML =
    '<span class="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-2 animate-pulse"></span>Total Tersedia: ' +
    availableUnits.length + ' kamar';

  if (availableUnits.length === 0) {
    container.innerHTML =
      '<div class="col-span-full text-center py-10 text-slate-500 font-semibold border border-[#334155] rounded-lg">Tidak ada kamar yang kosong pada tanggal tersebut.</div>';

    renderPagination(1);
    return;
  }

  const totalPages = Math.ceil(availableUnits.length / itemsPerPage);

  if (currentPage > totalPages) currentPage = totalPages;
  if (currentPage < 1) currentPage = 1;

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedList = availableUnits.slice(startIndex, endIndex);

  container.innerHTML = paginatedList.map(function(u) {
    return '<div class="bg-[#1E293B] border-2 border-blue-500 rounded-xl shadow-lg p-5 flex flex-col justify-between min-h-[150px] relative overflow-hidden group hover:border-blue-500 transition-colors">' +

      '<div class="absolute top-0 right-0 w-16 h-16 bg-blue-500/10 rounded-bl-full pointer-events-none"></div>' +

      '<div class="flex items-center gap-3 mb-3 relative z-10">' +
        '<div class="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center flex-shrink-0">' +
          '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>' +
        '</div>' +
        '<div>' +
          '<h3 class="font-bold text-lg text-white">Unit ' + u.name + '</h3>' +
          '<p class="text-xs text-slate-400 font-medium">' + (u.type || 'Standard') + '</p>' +
        '</div>' +
      '</div>' +

      '<div class="flex items-center justify-start border-t border-slate-700 mt-2 pt-3 relative z-10">' +
        '<span class="text-[10px] font-extrabold uppercase tracking-wider text-blue-400 bg-blue-500/10 px-2 py-1 rounded">Tersedia</span>' +
      '</div>' +

    '</div>';
  }).join('');

  renderPagination(totalPages || 1);
}

// =========================================
// PAGINATION
// =========================================
function renderPagination(totalPages) {
  const listContainer = document.getElementById('availabilityList');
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

    const btnClass = isActive
      ? 'text-blue-400 font-bold'
      : 'text-slate-400 hover:text-white';

    html += `<button type="button" onclick="changePage(${i})" class="w-6 h-6 flex items-center justify-center text-xs transition ${btnClass}">${i}</button>`;
  }

  const nextDisabled = currentPage === pages;

  html += `<button type="button" onclick="changePage(${currentPage + 1})" ${nextDisabled ? 'disabled' : ''} class="px-2 py-1 text-xs text-slate-400 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed">Next</button>`;

  paginationContainer.innerHTML = html;
}

window.changePage = function(page) {
  currentPage = page;
  renderList();
};

// Jalankan
loadData();
