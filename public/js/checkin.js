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
const todayStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');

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
// INJEKSI CSS SAKTI (DIPAKU MATI DI POJOK KANAN BAWAH)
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
      }
    }
  `;
  document.head.appendChild(style);
}
// =========================================

function getLocalDateStr(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function loadFilters() {
  try {
    const props = await apiFetch('/api/properties');
    allProperties = props.data || [];
    
    // SATPAM DATA LEAK: Simpan ID properti yang boleh diakses
    const allowedPropIds = allProperties.map(p => String(p.id));

    const propSelect = document.getElementById('filterProperty');
    allProperties.forEach(function (p) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      propSelect.appendChild(opt);
    });

    const units = await apiFetch('/api/units');
    
    // SATPAM DATA LEAK: Filter unit berdasarkan properti yang boleh diakses
    allUnits = (units.data || []).filter(function(u) {
      return allowedPropIds.includes(String(u.propertyId));
    });

  } catch (err) {
    console.error('Gagal load filter:', err);
  }
}

window.updateUnitFilter = function() {
  const propId = document.getElementById('filterProperty').value;
  const unitSelect = document.getElementById('filterUnit');
  unitSelect.innerHTML = '<option value="">Semua Unit</option>';
  
  const filtered = propId ? allUnits.filter(function (u) { return String(u.propertyId) === propId; }) : allUnits;
  filtered.forEach(function (u) {
    const opt = document.createElement('option');
    opt.value = u.id;
    opt.textContent = 'Unit ' + u.name;
    unitSelect.appendChild(opt);
  });

  currentPage = 1;
  filterBookings();
};

window.filterBookings = function() {
  currentPage = 1;
  renderList();
};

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
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-');
}

function hitungMalam(checkIn, checkOut) {
  const ci = new Date(checkIn);
  const co = new Date(checkOut);
  const diff = Math.round((co - ci) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}

function renderList() {
  const filterProp = document.getElementById('filterProperty').value;
  const filterUnit = document.getElementById('filterUnit').value;
  
  let startFilter = year + '-01-01';
  let endFilter = year + '-12-31';

  if (datePicker && datePicker.selectedDates.length > 0) {
    startFilter = datePicker.formatDate(datePicker.selectedDates[0], "Y-m-d");
    if (datePicker.selectedDates.length > 1) {
      endFilter = datePicker.formatDate(datePicker.selectedDates[1], "Y-m-d");
    } else {
      endFilter = startFilter;
    }
  }

  const container = document.getElementById('bookingList');
  const summaryBadge = document.getElementById('summaryBadge');

  const list = allBookings.filter(function (b) {
    const bStart = getLocalDateStr(b.checkIn);
    const bEnd = getLocalDateStr(b.checkOut);
    
    const inDateRange = (bStart <= endFilter) && (bEnd >= startFilter);
    
    const matchProp = !filterProp || (b.unit && String(b.unit.propertyId) === filterProp);
    const matchUnit = !filterUnit || String(b.unitId) === filterUnit;

    return b.status !== 'cancelled' && inDateRange && matchProp && matchUnit;
  });

  list.sort((a, b) => new Date(a.checkIn) - new Date(b.checkIn));
  summaryBadge.innerHTML = '<span class="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-2"></span>Total: ' + list.length + ' booking';

  if (list.length === 0) {
    container.innerHTML = '<div class="col-span-full bg-[#1E293B] rounded-lg p-10 text-center text-slate-500 font-semibold border border-[#334155]">Tidak ada booking yang sesuai filter.</div>';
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
    const nights = hitungMalam(b.checkIn, b.checkOut);
    const ci = formatDate(b.checkIn);
    const co = formatDate(b.checkOut);
    
    const ciStr = getLocalDateStr(b.checkIn);
    let statusText = 'BOOKED';
    if (b.status === 'checked_in') statusText = 'CHECK-IN';
    else if (b.status === 'checked_out') statusText = 'CHECK-OUT';
    else if (ciStr > todayStr) statusText = 'NEW';

    return '<div class="bg-[#1E293B] border-2 border-blue-500 rounded-xl shadow-lg p-4 flex flex-col justify-between min-h-[180px]">' +
      
      '<div class="flex items-center justify-between mb-3">' +
        '<div class="flex items-center gap-2">' +
          '<div class="w-6 h-6 rounded-full flex items-center justify-center text-white font-bold text-[9px]" style="background:' + color.bg + '">' + color.label.substring(0,2) + '</div>' +
          '<span class="font-extrabold text-sm tracking-wide" style="color: ' + color.bg + ' !important;">' + color.label + '</span>' +
        '</div>' +
        '<div class="text-blue-900 bg-white font-bold text-[10px] px-2 py-1 rounded shadow-sm">' + unitName + '</div>' +
      '</div>' +

      '<div class="flex flex-col gap-1.5 mt-1">' +
        '<div class="flex justify-between text-xs text-gray-300"><span>Guest</span><span class="font-bold text-white truncate max-w-[110px]">' + (b.guestName ? b.guestName : '-') + '</span></div>' +
        '<div class="flex justify-between text-xs text-gray-300"><span>Night</span><span class="font-bold text-white">' + nights + '</span></div>' +
        '<div class="flex justify-between text-xs"><span style="color: #10B981 !important; font-weight: bold;">Check In</span><span style="color: #10B981 !important; font-weight: bold;">' + ci + '</span></div>' +
        '<div class="flex justify-between text-xs"><span style="color: #F43F5E !important; font-weight: bold;">Check Out</span><span style="color: #F43F5E !important; font-weight: bold;">' + co + '</span></div>' +
      '</div>' +

      '<div class="border-t-2 border-slate-500 mt-3 pt-2">' +
        '<div class="text-blue-400 text-[10px] font-semibold">Status</div>' +
        '<div class="text-blue-500 font-bold text-xs uppercase">' + statusText + '</div>' +
      '</div>' +

    '</div>';
  }).join('');

  renderPagination(totalPages || 1);
}

// === FUNGSI PAGINATION ===
function renderPagination(totalPages) {
  const listContainer = document.getElementById('bookingList');
  let paginationContainer = document.getElementById('paginationContainer');

  if (!paginationContainer) {
    paginationContainer = document.createElement('div');
    paginationContainer.id = 'paginationContainer';
    listContainer.parentNode.insertBefore(paginationContainer, listContainer.nextSibling);
  }

  const pages = Math.max(1, totalPages); 
  let html = '';

  // === PREV (ukuran diperkecil pakai inline style) ===
  const prevDisabled = currentPage === 1;
  html += `<button type="button" onclick="changePage(${currentPage - 1})" ${prevDisabled ? 'disabled' : ''} style="padding:4px 8px;font-size:10px;line-height:1;" class="bg-[#1E293B] border border-[#334155] text-slate-300 font-semibold rounded-md hover:bg-[#334155] transition disabled:opacity-50 disabled:cursor-not-allowed">Prev</button>`;

  // === NOMOR HALAMAN (ukuran diperkecil pakai inline style) ===
  const maxVisible = 3;
  let startPage = Math.max(1, currentPage - 1);
  let endPage = Math.min(pages, startPage + maxVisible - 1);

  if (endPage - startPage + 1 < maxVisible) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  for (let i = startPage; i <= endPage; i++) {
    const isActive = currentPage === i;
    const btnClass = isActive 
      ? 'bg-blue-600 text-white border-blue-600' 
      : 'bg-[#1E293B] border border-[#334155] text-slate-300 hover:bg-[#334155]';
      
    html += `<button type="button" onclick="changePage(${i})" style="width:26px;height:26px;font-size:10px;" class="flex items-center justify-center rounded-md font-semibold transition ${btnClass}">${i}</button>`;
  }

  // === NEXT (ukuran diperkecil pakai inline style) ===
  const nextDisabled = currentPage === pages;
  html += `<button type="button" onclick="changePage(${currentPage + 1})" ${nextDisabled ? 'disabled' : ''} style="padding:4px 8px;font-size:10px;line-height:1;" class="bg-[#1E293B] border border-[#334155] text-slate-300 font-semibold rounded-md hover:bg-[#334155] transition disabled:opacity-50 disabled:cursor-not-allowed">Next</button>`;

  paginationContainer.innerHTML = html;
}

window.changePage = function(page) {
  currentPage = page;
  renderList();
};

function initDatePicker() {
  if (typeof flatpickr !== 'undefined') {
    const currentYear = new Date().getFullYear();
    const startOfYear = new Date(currentYear, 0, 1); 
    const endOfYear = new Date(currentYear, 11, 31); 

    datePicker = flatpickr("#dateRangePicker", {
      mode: "range",
      dateFormat: "Y-m-d",
      altInput: true,
      altFormat: "d/m/Y",
      locale: "id",
      onChange: function() {
        currentPage = 1; // Reset ke halaman 1 kalau tanggal diganti
        renderList();
      }
    });

    datePicker.setDate([startOfYear, endOfYear], true); 
  }
}

window.resetDateFilter = function() {
  if (datePicker) {
    const currentYear = new Date().getFullYear();
    const startOfYear = new Date(currentYear, 0, 1);
    const endOfYear = new Date(currentYear, 11, 31);
    datePicker.setDate([startOfYear, endOfYear], true); 
  }
};

// Jalankan
async function init() {
  await loadFilters();
  initDatePicker();
  await loadBookings();
}
init();