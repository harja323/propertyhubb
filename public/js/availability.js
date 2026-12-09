if (!requireAuth()) throw new Error('Not logged in');

let allUnits = [];
let allProperties = [];
let allBookings = [];
let allBlocks = [];
let datePicker = null;

// Fungsi untuk mendapatkan format YYYY-MM-DD (WIB)
function getLocalDateStr(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const todayStr = getLocalDateStr(new Date());

async function loadData() {
  try {
    // 1. Ambil data properti
    const props = await apiFetch('/api/properties');
    allProperties = props.data || [];
    const propSelect = document.getElementById('filterProperty');
    allProperties.forEach(function (p) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      propSelect.appendChild(opt);
    });

    // 2. Ambil data unit
    const units = await apiFetch('/api/units');
    allUnits = units.data || [];

    // 3. Ambil data bookingan
    const bookings = await apiFetch('/api/bookings');
    allBookings = bookings.data || [];

    // 4. Ambil data blocked dates
    try {
      const blocks = await apiFetch('/api/bookings/block');
      allBlocks = blocks.data || [];
    } catch(e) { allBlocks = []; }

    // Event Listener untuk Filter
    propSelect.addEventListener('change', function() {
      updateUnitOptions();
      renderList();
    });
    
    document.getElementById('filterUnit').addEventListener('change', renderList);

    // Inisialisasi Tanggal & Tampilkan
    initDatePicker();
    renderList();

  } catch (err) {
    console.error('Gagal load data:', err);
    document.getElementById('availabilityList').innerHTML = '<div class="col-span-full text-center py-10 text-red-400 font-semibold">Gagal memuat data: ' + err.message + '</div>';
  }
}

function updateUnitOptions() {
  const propId = document.getElementById('filterProperty').value;
  const unitSelect = document.getElementById('filterUnit');
  unitSelect.innerHTML = '<option value="">Semua Unit</option>';
  
  const filtered = propId ? allUnits.filter(u => String(u.propertyId) === propId) : allUnits;
  filtered.forEach(function (u) {
    const opt = document.createElement('option');
    opt.value = u.id;
    opt.textContent = 'Unit ' + u.name;
    unitSelect.appendChild(opt);
  });
}

function initDatePicker() {
  if (typeof flatpickr !== 'undefined') {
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
    // Paksa set tanggal setelah inisialisasi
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

function renderList() {
  const filterProp = document.getElementById('filterProperty').value;
  const filterUnit = document.getElementById('filterUnit').value;
  const container = document.getElementById('availabilityList');
  const summaryBadge = document.getElementById('summaryBadge');

  // Ambil tanggal dari Flatpickr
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

  // (Baris untuk mengubah teks todayDate SUDAH DIHAPUS)

  // 1. Filter Unit berdasarkan properti & unit
  let filteredUnits = allUnits;
  if (filterProp) filteredUnits = filteredUnits.filter(u => String(u.propertyId) === filterProp);
  if (filterUnit) filteredUnits = filteredUnits.filter(u => String(u.id) === filterUnit);

  // 2. Cari unit yang KOSONG pada rentang tanggal tersebut
  const availableUnits = filteredUnits.filter(function (unit) {
    
    // Cek tabrakan dengan Bookingan
    const hasOverlappingBooking = allBookings.some(function (b) {
      if (b.status === 'cancelled' || b.unitId !== unit.id) return false;
      const bStart = getLocalDateStr(b.checkIn);
      const bEnd = getLocalDateStr(b.checkOut);
      
      return (bStart <= endFilter) && (bEnd > startFilter);
    });

    if (hasOverlappingBooking) return false;

    // Cek tabrakan dengan Blocked Date
    const hasOverlappingBlock = allBlocks.some(function (bl) {
      if (bl.unitId !== unit.id) return false;
      const bStart = getLocalDateStr(bl.startDate);
      const bEnd = getLocalDateStr(bl.endDate);
      
      return (bStart <= endFilter) && (bEnd > startFilter);
    });

    if (hasOverlappingBlock) return false;

    return true;
  });

  summaryBadge.innerHTML = '<span class="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-2 animate-pulse"></span>Total Tersedia: ' + availableUnits.length + ' kamar';

  if (availableUnits.length === 0) {
    container.innerHTML = '<div class="col-span-full text-center py-10 text-slate-500 font-semibold border border-[#334155] rounded-lg">Tidak ada kamar yang kosong pada tanggal tersebut.</div>';
    return;
  }

  // 3. Tampilkan Kartu Unit
  container.innerHTML = availableUnits.map(function (u) {
    return '<div class="bg-[#1E293B] border-2 border-emerald-500/50 rounded-xl shadow-lg p-5 flex flex-col justify-between min-h-[150px] relative overflow-hidden group hover:border-emerald-500 transition-colors">' +
      
      '<div class="absolute top-0 right-0 w-16 h-16 bg-emerald-500/10 rounded-bl-full pointer-events-none"></div>' +

      '<div class="flex items-center gap-3 mb-3 relative z-10">' +
        '<div class="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0">' +
          '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>' +
        '</div>' +
        '<div>' +
          '<h3 class="font-bold text-lg text-white">Unit ' + u.name + '</h3>' +
          '<p class="text-xs text-slate-400 font-medium">' + (u.type || 'Standard') + '</p>' +
        '</div>' +
      '</div>' +

      '<div class="flex items-center justify-start border-t border-slate-700 mt-2 pt-3 relative z-10">' +
        '<span class="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded">Tersedia</span>' +
      '</div>' +

    '</div>';
  }).join('');
}

// Jalankan
loadData();