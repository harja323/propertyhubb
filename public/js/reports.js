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

    select:focus,
    select:focus-visible {
      outline: none !important;
      box-shadow: none !important;
    }

    #filterProperty,
    #filterUnit,
    #filterOta,
    #reportType,
    #monthSingle,
    #yearSingle,
    #yearOnly,
    #rangeStartMonth,
    #rangeEndMonth,
    #rangeYear {
      background-color: rgba(255,255,255,0.06) !important;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%23CBD5E1' stroke-width='2.5'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E") !important;
      background-repeat: no-repeat !important;
      background-position: right 0.85rem center !important;
      background-size: 14px 14px !important;
      border: 1px solid rgba(255,255,255,0.14) !important;
      border-radius: 0.85rem !important;
      color: #F8FAFC !important;
      appearance: none !important;
      -webkit-appearance: none !important;
      -moz-appearance: none !important;
      padding-right: 2.25rem !important;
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

    @keyframes reportsDropdownPop {
      from { opacity: 0; transform: translateY(6px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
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
// SHARED DROPDOWN BUILDER (LIQUID GLASS)
// ==================
function buildCustomDropdown(cfg) {
  const { idPrefix, selectId } = cfg;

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
    max-width: calc(100vw - 16px);
    background: linear-gradient(165deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.06) 100%);
    border: 1px solid rgba(255,255,255,0.16);
    border-radius: 14px;
    padding: 6px;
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
    animation: reportsDropdownPop 0.16s ease-out;
  `;

  const pinned = document.createElement('div');
  pinned.id = pinnedId;
  pinned.style.cssText = `
    background: transparent;
    border-bottom: 1px solid rgba(255,255,255,0.10);
    padding-bottom: 4px;
    margin-bottom: 4px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex-shrink: 0;
  `;

  const list = document.createElement('div');
  list.id = listId;
  list.style.cssText = `
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    gap: 2px;
    background: transparent;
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
    height: 44px;
    flex-shrink: 0;
    box-sizing: border-box;
    text-align: left;
    padding: 10px 12px;
    border-radius: 8px;
    color: ${isSelected ? '#FFFFFF' : '#E2E8F0'};
    background-color: ${isSelected ? 'rgba(255,255,255,0.14)' : 'transparent'};
    font-size: 13px;
    font-weight: ${isSelected ? '700' : '500'};
    cursor: pointer;
    border: ${isSelected ? '1px solid rgba(255,255,255,0.16)' : '1px solid transparent'};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    box-shadow: ${isSelected ? 'inset 0 1px 0 rgba(255,255,255,0.18)' : 'none'};
    -webkit-appearance: none !important;
    appearance: none !important;
    outline: none !important;
    transition: background-color 0.12s ease;
    -webkit-tap-highlight-color: transparent;
    user-select: none;
    line-height: 24px;
  `;

  button.addEventListener('mouseenter', function () {
    if (select.value !== value) {
      button.style.backgroundColor = 'rgba(255,255,255,0.07)';
    }
  });

  button.addEventListener('mouseleave', function () {
    if (select.value !== value) {
      button.style.backgroundColor = 'transparent';
    }
  });

  button.addEventListener('click', function (event) {
    event.stopPropagation();
    button.blur();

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

  const hasPinned = !!cfg.pinnedText;
  const listItems = Array.from(select.options).filter(function (o) {
    return hasPinned ? o.value !== '' : true;
  });

  const maxItems = cfg.maxItems || listItems.length;
  const visibleCount = Math.min(listItems.length, maxItems);

  const itemH = 44;
  const gap = 2;
  const listContentH = visibleCount * itemH + Math.max(0, visibleCount - 1) * gap;
  const pinnedH = hasPinned ? 48 : 0;
  const padding = 12;

  // Batasi tinggi list kalau item lebih banyak dari maxItems → sisanya scroll
  if (listItems.length > visibleCount) {
    list.style.maxHeight = listContentH + 'px';
  } else {
    list.style.maxHeight = 'calc(100vh - 80px)';
  }

  const rawHeight = listContentH + pinnedH + padding;
  const maxPossibleH = window.innerHeight - 20;
  const estimatedHeight = Math.min(rawHeight, maxPossibleH);

  const isMobile = window.innerWidth <= 768;

  let left, top;

  if (isMobile) {
    // MOBILE: center di layar
    const width = Math.min(dropdownWidth, window.innerWidth - 24);
    left = (window.innerWidth - width) / 2;
    top = Math.max(10, (window.innerHeight - estimatedHeight) / 2);

    dropdown.style.width = width + 'px';
    dropdown.style.left = left + 'px';
    dropdown.style.top = top + 'px';
  } else {
    // DESKTOP: anchor di bawah/atas select
    left = rect.left;
    if (left + dropdownWidth > window.innerWidth - 10) {
      left = window.innerWidth - dropdownWidth - 10;
    }
    left = Math.max(10, left);

    top = rect.bottom + 8;

    if (top + estimatedHeight > window.innerHeight - 10) {
      const spaceAbove = rect.top - 10;

      if (estimatedHeight <= spaceAbove) {
        top = rect.top - estimatedHeight - 8;
      } else {
        top = Math.max(10, window.innerHeight - estimatedHeight - 10);
      }
    }

    top = Math.max(10, top);

    dropdown.style.width = dropdownWidth + 'px';
    dropdown.style.left = left + 'px';
    dropdown.style.top = top + 'px';
  }

  pinned.innerHTML = '';
  list.innerHTML = '';

  if (hasPinned) {
    pinned.style.display = 'flex';
    addOptionButton(cfg, pinned, cfg.pinnedText, '');
  } else {
    pinned.style.display = 'none';
  }

  listItems.forEach(function (opt) {
    addOptionButton(cfg, list, opt.textContent, opt.value);
  });

  dropdown.style.display = 'flex';
}

function closeCustomDropdown(cfg) {
  if (cfg && cfg._dropdown) {
    cfg._dropdown.style.display = 'none';
  }
}

// ==================
// KONFIGURASI DROPDOWN
// ==================
const propertyDropdownCfg = {
  idPrefix: 'property',
  pinnedText: 'Semua Property',
  selectId: 'filterProperty',
  maxItems: 5,            // tampil 5 properti, sisanya scroll
  onAfterPick: function(select, value) {
    if (typeof window.updateUnitOptions === 'function') {
      window.updateUnitOptions(true);
    } else {
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
};

const unitDropdownCfg = {
  idPrefix: 'unit',
  pinnedText: 'Semua Unit',
  selectId: 'filterUnit',
  maxItems: 5,            // tampil 5 unit, sisanya scroll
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

const reportTypeDropdownCfg = {
  idPrefix: 'reportType',
  pinnedText: null,
  selectId: 'reportType',
  onAfterPick: function(select) {
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
};

// BULAN → tampil 6 (Jan–Jun), sisanya scroll
const monthSingleDropdownCfg = {
  idPrefix: 'monthSingle',
  pinnedText: null,
  selectId: 'monthSingle',
  maxItems: 6,
  onAfterPick: function(select) {
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
};

const yearSingleDropdownCfg = {
  idPrefix: 'yearSingle',
  pinnedText: null,
  selectId: 'yearSingle',
  onAfterPick: function(select) {
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
};

const yearOnlyDropdownCfg = {
  idPrefix: 'yearOnly',
  pinnedText: null,
  selectId: 'yearOnly',
  onAfterPick: function(select) {
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
};

const rangeStartMonthDropdownCfg = {
  idPrefix: 'rangeStartMonth',
  pinnedText: null,
  selectId: 'rangeStartMonth',
  maxItems: 6,
  onAfterPick: function(select) {
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
};

const rangeEndMonthDropdownCfg = {
  idPrefix: 'rangeEndMonth',
  pinnedText: null,
  selectId: 'rangeEndMonth',
  maxItems: 6,
  onAfterPick: function(select) {
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
};

const rangeYearDropdownCfg = {
  idPrefix: 'rangeYear',
  pinnedText: null,
  selectId: 'rangeYear',
  onAfterPick: function(select) {
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
};

const allDropdownConfigs = [
  propertyDropdownCfg,
  unitDropdownCfg,
  otaDropdownCfg,
  reportTypeDropdownCfg,
  monthSingleDropdownCfg,
  yearSingleDropdownCfg,
  yearOnlyDropdownCfg,
  rangeStartMonthDropdownCfg,
  rangeEndMonthDropdownCfg,
  rangeYearDropdownCfg
];

function closeAllDropdownsExcept(cfg) {
  allDropdownConfigs.forEach(function (c) {
    if (c !== cfg) closeCustomDropdown(c);
  });
}

function openDropdownByCfg(cfg) {
  closeAllDropdownsExcept(cfg);
  openCustomDropdown(cfg);
}

// ==================
// WRAPPER (kompatibilitas)
// ==================
function closePropertyDropdown() { closeCustomDropdown(propertyDropdownCfg); }
function openPropertyDropdown() { openDropdownByCfg(propertyDropdownCfg); }

function closeUnitDropdown() { closeCustomDropdown(unitDropdownCfg); }
function openUnitDropdown(units) { openDropdownByCfg(unitDropdownCfg); }

function closeOtaDropdown() { closeCustomDropdown(otaDropdownCfg); }
function openOtaDropdown() { openDropdownByCfg(otaDropdownCfg); }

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

  const ids = ['inputMonthly', 'inputYearly', 'inputRange', 'inputCustom'];

  ids.forEach(function(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('hidden');
    el.classList.remove('contents', 'grid');
  });

  const activeId =
    type === 'monthly' ? 'inputMonthly' :
    type === 'yearly' ? 'inputYearly' :
    type === 'range' ? 'inputRange' :
    type === 'custom' ? 'inputCustom' : null;

  if (activeId) {
    const activeEl = document.getElementById(activeId);
    if (activeEl) {
      activeEl.classList.remove('hidden');
      activeEl.classList.add('contents');
    }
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
  allDropdownConfigs.forEach(function (cfg) {
    const select = document.getElementById(cfg.selectId);
    if (!select) return;

    select.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      e.stopPropagation();
      openDropdownByCfg(cfg);
      select.blur();
    });

    select.addEventListener('mousedown', function (e) {
      e.preventDefault();
      e.stopPropagation();
    });

    select.addEventListener('touchstart', function (e) {
      e.preventDefault();
      e.stopPropagation();
    }, { passive: false });

    select.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
    });
  });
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