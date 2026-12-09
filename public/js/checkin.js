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
    const propSelect = document.getElementById('filterProperty');
    allProperties.forEach(function (p) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      propSelect.appendChild(opt);
    });

    const units = await apiFetch('/api/units');
    allUnits = units.data || [];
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

  filterBookings();
};

window.filterBookings = function() {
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
    return;
  }

  container.innerHTML = list.map(function (b) {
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
}

// Fungsi Inisialisasi Flatpickr yang DIPERBARUI
function initDatePicker() {
  if (typeof flatpickr !== 'undefined') {
    const currentYear = new Date().getFullYear();
    const startOfYear = new Date(currentYear, 0, 1); // 1 Januari
    const endOfYear = new Date(currentYear, 11, 31); // 31 Desember

    datePicker = flatpickr("#dateRangePicker", {
      mode: "range",
      dateFormat: "Y-m-d",
      altInput: true,
      altFormat: "d/m/Y",
      locale: "id",
      onChange: function() {
        renderList();
      }
    });

    // Paksa set tanggal setelah inisialisasi (parameter true = trigger onChange)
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