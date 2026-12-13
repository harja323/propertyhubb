if (!requireAuth()) throw new Error('Not logged in');

let allUnits = [];
let autoRefreshInterval = null;

// ==================
// LOAD FILTERS (PROPERTI & UNIT)
// ==================
async function loadFilters() {
  try {
    const propsRes = await apiFetch('/api/properties');
    const propSelect = document.getElementById('filterProperty');
    
    // 1. Simpan properti yang diizinkan (biasanya cuma "Noble Cove" buat Owner)
    const allowedProps = propsRes.data || [];
    const allowedPropIds = allowedProps.map(p => String(p.id));

    allowedProps.forEach(function (p) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      propSelect.appendChild(opt);
    });

    // 2. Tarik semua unit dari API
    const unitsRes = await apiFetch('/api/units');
    const allFetchedUnits = unitsRes.data || [];

    // 3. KUNCI PERBAIKANNYA DI SINI: Filter unit di Frontend!
    // Buang unit yang propertyId-nya nggak ada di allowedProps.
    allUnits = allFetchedUnits.filter(function(u) {
      return allowedPropIds.includes(String(u.propertyId));
    });

    updateUnitOptions();
  } catch (err) {
    console.error('Gagal load filter:', err);
  }
}

window.updateUnitOptions = function() {
  const propId = document.getElementById('filterProperty').value;
  const unitSelect = document.getElementById('filterUnit');
  unitSelect.innerHTML = '<option value="">Semua Unit</option>';
  
  // Karena allUnits udah difilter di atas, aman. 
  // Mau pilih "Semua Properti" atau "Noble Cove", unit test gak bakal muncul.
  const filtered = propId ? allUnits.filter(function (u) { return String(u.propertyId) === propId; }) : allUnits;
  
  filtered.forEach(function (u) {
    const opt = document.createElement('option');
    opt.value = u.id;
    opt.textContent = 'Unit ' + u.name;
    unitSelect.appendChild(opt);
  });
  
  fetchReport(); // AUTO-CALCULATE
};

// ==================
// DEFAULT NILAI INPUT
// ==================
const now = new Date();
const currentMonth = now.getMonth() + 1;
const currentYear = now.getFullYear();

document.getElementById('monthSingle').value = currentMonth;
document.getElementById('yearSingle').value = currentYear;
document.getElementById('yearOnly').value = currentYear;
document.getElementById('rangeStartMonth').value = 1;
document.getElementById('rangeEndMonth').value = currentMonth;
document.getElementById('rangeYear').value = currentYear;

const yyyy = now.getFullYear();
const mm = String(now.getMonth() + 1).padStart(2, '0');
const dd = String(now.getDate()).padStart(2, '0');
document.getElementById('customStartDate').value = `${yyyy}-${mm}-01`;
document.getElementById('customEndDate').value = `${yyyy}-${mm}-${dd}`;

// ==================
// TOGGLE JENIS LAPORAN
// ==================
window.toggleReportType = function() {
  const type = document.getElementById('reportType').value;
  
  document.getElementById('inputMonthly').classList.add('hidden');
  document.getElementById('inputMonthly').classList.remove('grid');
  document.getElementById('inputYearly').classList.add('hidden');
  document.getElementById('inputRange').classList.add('hidden');
  document.getElementById('inputRange').classList.remove('grid');
  document.getElementById('inputCustom').classList.add('hidden');
  document.getElementById('inputCustom').classList.remove('grid');

  if (type === 'monthly') {
    document.getElementById('inputMonthly').classList.remove('hidden');
    document.getElementById('inputMonthly').classList.add('grid');
  } else if (type === 'yearly') {
    document.getElementById('inputYearly').classList.remove('hidden');
  } else if (type === 'range') {
    document.getElementById('inputRange').classList.remove('hidden');
    document.getElementById('inputRange').classList.add('grid');
  } else if (type === 'custom') {
    document.getElementById('inputCustom').classList.remove('hidden');
    document.getElementById('inputCustom').classList.add('grid');
  }
  
  fetchReport(); // AUTO-CALCULATE
};

// ==================
// FETCH REPORT
// ==================
window.fetchReport = async function() {
  const type = document.getElementById('reportType').value;
  const unitId = document.getElementById('filterUnit').value;
  const ota = document.getElementById('filterOta').value;
  const resultEl = document.getElementById('reportResult');
  const nightsEl = document.getElementById('reportNights');
  
  let startDate, endDate;

  if (type === 'monthly') {
    const m = Number(document.getElementById('monthSingle').value);
    const y = Number(document.getElementById('yearSingle').value);
    startDate = new Date(Date.UTC(y, m - 1, 1));
    endDate = new Date(Date.UTC(y, m, 0)); 
  } else if (type === 'yearly') {
    const y = Number(document.getElementById('yearOnly').value);
    startDate = new Date(Date.UTC(y, 0, 1));
    endDate = new Date(Date.UTC(y, 11, 31)); 
  } else if (type === 'range') {
    const mStart = Number(document.getElementById('rangeStartMonth').value);
    const mEnd = Number(document.getElementById('rangeEndMonth').value);
    const y = Number(document.getElementById('rangeYear').value);
    
    if (mStart > mEnd) {
      showToast('Bulan mulai tidak boleh lebih besar dari bulan akhir!', 'error');
      return;
    }
    startDate = new Date(Date.UTC(y, mStart - 1, 1));
    endDate = new Date(Date.UTC(y, mEnd, 0)); 
  } else if (type === 'custom') {
    const startVal = document.getElementById('customStartDate').value;
    const endVal = document.getElementById('customEndDate').value;
    
    if (!startVal || !endVal) {
      return; // Skip silently, user masih isi
    }
    startDate = new Date(startVal);
    endDate = new Date(endVal);
    
    if (startDate > endDate) {
      showToast('Tanggal mulai tidak boleh melebihi tanggal akhir!', 'error');
      return;
    }
  }

  const startStr = startDate.toISOString().slice(0, 10);
  const endStr = endDate.toISOString().slice(0, 10);

  try {
    let url = '/api/dashboard/report?startDate=' + startStr + '&endDate=' + endStr;
    if (unitId) url += '&unitId=' + unitId;
    if (ota) url += '&ota=' + ota;

    const res = await apiFetch(url);
    
    // Update angka dengan animasi singkat
    resultEl.style.opacity = '0.5';
    nightsEl.style.opacity = '0.5';
    
    setTimeout(function() {
      resultEl.textContent = res.data.total;
      nightsEl.textContent = res.data.totalNights;
      resultEl.style.opacity = '1';
      nightsEl.style.opacity = '1';
    }, 150);
    
  } catch (err) {
    console.error('fetchReport:', err);
    resultEl.textContent = 'Error';
    nightsEl.textContent = 'Error';
  }
};

// ==================
// AUTO-CALCULATE SAAT FILTER BERUBAH
// ==================
function bindAutoCalculate() {
  const filterIds = [
    'filterProperty', 'filterUnit', 'filterOta',
    'monthSingle', 'yearSingle', 'yearOnly',
    'rangeStartMonth', 'rangeEndMonth', 'rangeYear',
    'customStartDate', 'customEndDate'
  ];
  
  filterIds.forEach(function(id) {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', fetchReport);
    }
  });
}

// ==================
// AUTO-REFRESH TIAP 30 DETIK
// ==================
function startAutoRefresh() {
  if (autoRefreshInterval) clearInterval(autoRefreshInterval);
  
  autoRefreshInterval = setInterval(function() {
    if (!document.hidden) {
      fetchReport();
    }
  }, 30000); 
}

// ==================
// INIT
// ==================
async function init() {
  await loadFilters();
  bindAutoCalculate();
  await fetchReport();
  startAutoRefresh();
}

init();