if (!requireAuth()) throw new Error('Not logged in');

// =========================================
// HIDE SCROLLBAR GLOBAL + AUTOFILL GELAP
// =========================================
if (!document.getElementById('reports-global-css')) {
  const style = document.createElement('style');
  style.id = 'reports-global-css';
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
    select:-webkit-autofill,
    textarea:-webkit-autofill,
    input:autofill,
    select:autofill,
    textarea:autofill {
      -webkit-box-shadow: 0 0 0 1000px #0F172A inset !important;
      box-shadow: 0 0 0 1000px #0F172A inset !important;
      -webkit-text-fill-color: #F8FAFC !important;
      color: #F8FAFC !important;
      caret-color: #F8FAFC !important;
      transition: background-color 99999s ease-in-out 0s !important;
    }
  `;
  document.head.appendChild(style);
}

let allUnits = [];
let autoRefreshInterval = null;

// ==================
// LOAD FILTERS
// ==================
async function loadFilters() {
  try {
    const propsRes = await apiFetch('/api/properties');
    const propSelect = document.getElementById('filterProperty');

    const allowedProps = propsRes.data || [];
    const allowedPropIds = allowedProps.map(p => String(p.id));

    allowedProps.forEach(function (p) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      propSelect.appendChild(opt);
    });

    const unitsRes = await apiFetch('/api/units');
    const allFetchedUnits = unitsRes.data || [];

    allUnits = allFetchedUnits.filter(function (u) {
      return allowedPropIds.includes(String(u.propertyId));
    });

    updateUnitOptions(false);
  } catch (err) {
    console.error('Gagal load filter:', err);
  }
}

// ==================
// SHARED DROPDOWN BUILDER (TANPA TITLE)
// ==================
function buildCustomDropdown(cfg) {
  const {
    idPrefix,
    pinnedText,
    selectId,
    onAfterPick,
  } = cfg;

  const dropdownId = idPrefix + 'PickerDropdown';
  const pinnedId = idPrefix + 'PickerPinned';
  const listId = idPrefix + 'PickerList';

  if (document.getElementById(dropdownId)) return;

  const dropdown = document.createElement('div');
  dropdown.id = dropdownId;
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

  // PINNED
  const pinned = document.createElement('div');
  pinned.id = pinnedId;
  pinned.style.cssText = `
    background-color: #1E293B;
    border-bottom: 1px solid #334155;
    padding-bottom: 4px;
    margin-bottom: 4px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  `;

  // LIST
  const list = document.createElement('div');
  list.id = listId;
  list.style.cssText = `
    max-height: 96px;
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    gap: 4px;
    background-color: #1E293B;
  `;
  list.style.scrollbarWidth = 'none';
  list.style.msOverflowStyle = 'none';

  const style = document.createElement('style');
  style.textContent = `
    #${listId}::-webkit-scrollbar {
      display: none;
      width: 0;
    }
  `;
  document.head.appendChild(style);

  dropdown.appendChild(pinned);
  dropdown.appendChild(list);
  document.body.appendChild(dropdown);

  document.addEventListener('click', function (event) {
    const select = document.getElementById(selectId);
    if (!select) return;
    if (
      !dropdown.contains(event.target) &&
      !select.contains(event.target)
    ) {
      dropdown.style.display = 'none';
    }
  });

  window.addEventListener('resize', function () {
    dropdown.style.display = 'none';
  });

  cfg._dropdown = dropdown;
  cfg._pinned = pinned;
  cfg._list = list;

  return dropdown;
}

function addOptionButton(cfg, container, label, value) {
  const select = document.getElementById(cfg.selectId);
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

  button.addEventListener('mouseenter', function () {
    button.style.backgroundColor = '#334155';
  });

  button.addEventListener('mouseleave', function () {
    button.style.backgroundColor =
      select.value === value ? '#334155' : '#1E293B';
  });

  button.addEventListener('click', function (event) {
    // Kunci: cegah click bubble ke document
    // supaya dropdown baru (misal unit) yang auto-open tidak langsung ditutup
    event.stopPropagation();

    select.value = value;
    cfg._dropdown.style.display = 'none';

    if (typeof cfg.onAfterPick === 'function') {
      cfg.onAfterPick(select, value);
    }
  });

  container.appendChild(button);
}

function openCustomDropdown(cfg) {
  buildCustomDropdown(cfg);

  const dropdown = cfg._dropdown;
  const pinned = cfg._pinned;
  const list = cfg._list;
  const select = document.getElementById(cfg.selectId);

  const rect = select.getBoundingClientRect();
  const dropdownWidth = rect.width;

  let left = rect.left;
  let top = rect.bottom + 8;

  if (left + dropdownWidth > window.innerWidth - 10) {
    left = window.innerWidth - dropdownWidth - 10;
  }
  left = Math.max(10, left);

  const listItems = Array.from(select.options).filter(o => o.value !== '');
  // +1 untuk pinned (title sudah dihapus)
  const estimatedHeight = Math.min(300, 60 + (listItems.length + 1) * 48);

  if (top + estimatedHeight > window.innerHeight - 10) {
    top = window.innerHeight - estimatedHeight - 10;
  }
  top = Math.max(10, top);

  dropdown.style.width = dropdownWidth + 'px';
  dropdown.style.left = left + 'px';
  dropdown.style.top = top + 'px';

  pinned.innerHTML = '';
  list.innerHTML = '';

  addOptionButton(cfg, pinned, cfg.pinnedText, '');

  listItems.forEach(function (opt) {
    addOptionButton(cfg, list, opt.textContent, opt.value);
  });

  dropdown.style.display = 'block';
}

function closeCustomDropdown(cfg) {
  if (cfg && cfg._dropdown) {
    cfg._dropdown.style.display = 'none';
  }
}

// ==================
// KONFIGURASI 3 DROPDOWN
// ==================
const propertyDropdownCfg = {
  idPrefix: 'property',
  pinnedText: 'Semua Property',
  selectId: 'filterProperty',
  onAfterPick: function(select, value) {
    // Update unit list + auto-open dropdown unit
    if (typeof window.updateUnitOptions === 'function') {
      window.updateUnitOptions(true);
    } else {
      // Fallback: dispatch change (biar HTML onchange yang handle)
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
};

const unitDropdownCfg = {
  idPrefix: 'unit',
  pinnedText: 'Semua Unit',
  selectId: 'filterUnit',
  onAfterPick: function() {
    fetchReport();
  }
};

const otaDropdownCfg = {
  idPrefix: 'ota',
  pinnedText: 'Semua OTA',
  selectId: 'filterOta',
  onAfterPick: function(select) {
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
};

// ==================
// WRAPPER (kompatibilitas)
// ==================
function closePropertyDropdown() { closeCustomDropdown(propertyDropdownCfg); }
function openPropertyDropdown() {
  closeCustomDropdown(unitDropdownCfg);
  closeCustomDropdown(otaDropdownCfg);
  openCustomDropdown(propertyDropdownCfg);
}

function closeUnitDropdown() { closeCustomDropdown(unitDropdownCfg); }
function openUnitDropdown(units) {
  closeCustomDropdown(propertyDropdownCfg);
  closeCustomDropdown(otaDropdownCfg);
  openCustomDropdown(unitDropdownCfg);
}

function closeOtaDropdown() { closeCustomDropdown(otaDropdownCfg); }
function openOtaDropdown() {
  closeCustomDropdown(propertyDropdownCfg);
  closeCustomDropdown(unitDropdownCfg);
  openCustomDropdown(otaDropdownCfg);
}

// ==================
// UPDATE UNIT OPTIONS
// ==================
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

  if (showDropdown && propId) {
    openUnitDropdown(filtered);
  } else {
    closeUnitDropdown();
    fetchReport();
  }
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
window.toggleReportType = function () {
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

  fetchReport();
};

// ==================
// FETCH REPORT
// ==================
window.fetchReport = async function () {
  const type = document.getElementById('reportType').value;
  const propId = document.getElementById('filterProperty').value;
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

    if (!startVal || !endVal) return;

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

    if (unitId) {
      url += '&unitId=' + unitId;
    } else if (propId) {
      url += '&propertyId=' + propId;
    }

    if (ota) url += '&ota=' + ota;

    const res = await apiFetch(url);

    resultEl.style.opacity = '0.5';
    nightsEl.style.opacity = '0.5';

    setTimeout(function () {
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
// BIND POINTERDOWN → BUKA CUSTOM DROPDOWN
// ==================
function bindCustomDropdownTriggers() {
  const propSelect = document.getElementById('filterProperty');
  const unitSelect = document.getElementById('filterUnit');
  const otaSelect = document.getElementById('filterOta');

  if (propSelect) {
    propSelect.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      e.stopPropagation();
      openPropertyDropdown();
    });
    propSelect.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
    });
  }

  if (unitSelect) {
    unitSelect.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      e.stopPropagation();
      openUnitDropdown();
    });
    unitSelect.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
    });
  }

  if (otaSelect) {
    otaSelect.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      e.stopPropagation();
      openOtaDropdown();
    });
    otaSelect.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
    });
  }
}

// ==================
// AUTO-CALCULATE SAAT FILTER BERUBAH
// ==================
function bindAutoCalculate() {
  const filterIds = [
    'filterUnit',
    'filterOta',
    'monthSingle',
    'yearSingle',
    'yearOnly',
    'rangeStartMonth',
    'rangeEndMonth',
    'rangeYear',
    'customStartDate',
    'customEndDate'
  ];

  filterIds.forEach(function (id) {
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
  if (autoRefreshInterval) {
    clearInterval(autoRefreshInterval);
  }

  autoRefreshInterval = setInterval(function () {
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
  bindCustomDropdownTriggers();
  bindAutoCalculate();
  await fetchReport();
  startAutoRefresh();
}

init();