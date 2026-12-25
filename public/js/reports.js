if (!requireAuth()) throw new Error('Not logged in');

// =========================================
// HIDE SCROLLBAR GLOBAL + AUTOFILL GELAP + MOBILE GRID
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
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23CBD5E1'%3E%3Cpolygon points='4,7 20,7 12,19'/%3E%3C/svg%3E") !important;
      background-repeat: no-repeat !important;
      background-position: right 0.85rem center !important;
      background-size: 12px 12px !important;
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

    /* Paksa sub-filter non-aktif benar-benar hilang sebelum JS/Tailwind telat load */
    #inputMonthly.hidden,
    #inputYearly.hidden,
    #inputRange.hidden,
    #inputCustom.hidden {
      display: none !important;
    }

    /* =========================================
       MOBILE FILTER GRID — ANTI PENUH DI HP
       ========================================= */
    @media (max-width: 768px) {
      .reports-mobile-grid {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 10px 12px !important;
        align-items: end !important;
        width: 100% !important;
      }

      .reports-mobile-grid > * {
        min-width: 0 !important;
      }

      .reports-mobile-grid .reports-span-2 {
        grid-column: 1 / -1 !important;
      }

      .reports-mobile-grid .reports-subgrid {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 10px 12px !important;
        grid-column: 1 / -1 !important;
        width: 100% !important;
        align-items: end !important;
      }

      .reports-mobile-grid .reports-subgrid > * {
        min-width: 0 !important;
      }

      .reports-mobile-grid .reports-subgrid > .reports-span-2,
      .reports-mobile-grid .reports-subgrid > *:has(#rangeYear),
      .reports-mobile-grid .reports-subgrid > *:has(#yearOnly) {
        grid-column: 1 / -1 !important;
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
        width: 100% !important;
        min-width: 0 !important;
        box-sizing: border-box !important;
        height: 40px !important;
        padding: 8px 30px 8px 10px !important;
        font-size: 12.5px !important;
      }

      .reports-mobile-grid label {
        font-size: 11px !important;
        margin-bottom: 4px !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        display: block !important;
      }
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

  const hasHeader = !!cfg.headerText;
  const hasPinned = !!cfg.pinnedText;
  const listItems = Array.from(select.options).filter(function (o) {
    return hasPinned ? o.value !== '' : true;
  });

  const maxItems = cfg.maxItems || listItems.length;
  const visibleCount = Math.min(listItems.length, maxItems);

  const itemH = 44;
  const gap = 2;
  const listContentH = visibleCount * itemH + Math.max(0, visibleCount - 1) * gap;
  const headerH = hasHeader ? 34 : 0;
  const pinnedH = headerH + (hasPinned ? 48 : 0);
  const padding = 12;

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
    const width = Math.min(Math.max(dropdownWidth, 260), window.innerWidth - 24);
    left = (window.innerWidth - width) / 2;
    top = Math.max(10, (window.innerHeight - estimatedHeight) / 2);

    dropdown.style.width = width + 'px';
    dropdown.style.left = left + 'px';
    dropdown.style.top = top + 'px';
  } else {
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

  if (hasHeader) {
    const header = document.createElement('div');
    header.textContent = cfg.headerText;
    header.style.cssText = `
      padding: 6px 12px 4px;
      font-size: 10px;
      font-weight: 700;
      color: #94A3B8;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      line-height: 1.4;
      margin-bottom: 2px;
      flex-shrink: 0;
      pointer-events: none;
      user-select: none;
    `;
    pinned.appendChild(header);
  }

  if (hasPinned) {
    addOptionButton(cfg, pinned, cfg.pinnedText, '');
  }

  if (hasHeader || hasPinned) {
    pinned.style.display = 'flex';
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
  maxItems: 5,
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
  maxItems: 5,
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
  headerText: 'Jenis Laporan',
  pinnedText: null,
  selectId: 'reportType',
  onAfterPick: function(select) {
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
};

const monthSingleDropdownCfg = {
  idPrefix: 'monthSingle',
  headerText: 'Pilih Bulan',
  pinnedText: null,
  selectId: 'monthSingle',
  maxItems: 6,
  onAfterPick: function(select) {
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
};

const yearSingleDropdownCfg = {
  idPrefix: 'yearSingle',
  headerText: 'Pilih Tahun',
  pinnedText: null,
  selectId: 'yearSingle',
  onAfterPick: function(select) {
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
};

const yearOnlyDropdownCfg = {
  idPrefix: 'yearOnly',
  headerText: 'Pilih Tahun',
  pinnedText: null,
  selectId: 'yearOnly',
  onAfterPick: function(select) {
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
};

const rangeStartMonthDropdownCfg = {
  idPrefix: 'rangeStartMonth',
  headerText: 'Dari Bulan',
  pinnedText: null,
  selectId: 'rangeStartMonth',
  maxItems: 6,
  onAfterPick: function(select) {
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
};

const rangeEndMonthDropdownCfg = {
  idPrefix: 'rangeEndMonth',
  headerText: 'Sampai Bulan',
  pinnedText: null,
  selectId: 'rangeEndMonth',
  maxItems: 6,
  onAfterPick: function(select) {
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
};

const rangeYearDropdownCfg = {
  idPrefix: 'rangeYear',
  headerText: 'Pilih Tahun',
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
// MOBILE FILTER LAYOUT SETUP
// ==================
function markDirectChildForGrid(container, el, span2) {
  if (!container || !el) return;

  let node = el;
  let guard = 0;

  while (node && node.parentElement && node.parentElement !== container && guard < 5) {
    node = node.parentElement;
    guard++;
  }

  if (node && node.parentElement === container) {
    node.classList.add('reports-span-2');
  }
}

function setupReportsMobileLayout() {
  const propSelect = document.getElementById('filterProperty');
  const reportType = document.getElementById('reportType');
  if (!propSelect) return;

  let container = propSelect.parentElement;
  let guard = 0;

  while (container && guard < 5) {
    if (
      container.querySelector('#filterUnit') &&
      container.querySelector('#reportType')
    ) {
      break;
    }
    container = container.parentElement;
    guard++;
  }

  if (!container) return;

  container.classList.add('reports-mobile-grid');

  const unitSelect = document.getElementById('filterUnit');
  const otaSelect = document.getElementById('filterOta');

  markDirectChildForGrid(container, propSelect, true);
  if (unitSelect) markDirectChildForGrid(container, unitSelect, true);

  if (otaSelect) markDirectChildForGrid(container, otaSelect, false);
  if (reportType) markDirectChildForGrid(container, reportType, false);

  const rangeYear = document.getElementById('rangeYear');
  if (rangeYear && rangeYear.parentElement) {
    rangeYear.parentElement.classList.add('reports-span-2');
  }

  const yearOnly = document.getElementById('yearOnly');
  if (yearOnly && yearOnly.parentElement) {
    yearOnly.parentElement.classList.add('reports-span-2');
  }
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
function applyDefaultDateValues() {
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const monthSingle = document.getElementById('monthSingle');
  const yearSingle = document.getElementById('yearSingle');
  const yearOnly = document.getElementById('yearOnly');
  const rangeStartMonth = document.getElementById('rangeStartMonth');
  const rangeEndMonth = document.getElementById('rangeEndMonth');
  const rangeYear = document.getElementById('rangeYear');

  if (monthSingle) monthSingle.value = currentMonth;
  if (yearSingle) yearSingle.value = currentYear;
  if (yearOnly) yearOnly.value = currentYear;
  if (rangeStartMonth) rangeStartMonth.value = 1;
  if (rangeEndMonth) rangeEndMonth.value = currentMonth;
  if (rangeYear) rangeYear.value = currentYear;

  const yyyy = currentYear;
  const mm = String(currentMonth).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');

  const customStart = document.getElementById('customStartDate');
  const customEnd = document.getElementById('customEndDate');

  if (customStart) customStart.value = `${yyyy}-${mm}-01`;
  if (customEnd) customEnd.value = `${yyyy}-${mm}-${dd}`;
}

// ==================
// APPLY JENIS LAPORAN UI (TANPA FETCH OPSIONAL)
// ==================
function applyReportTypeUI(shouldFetch) {
  const typeEl = document.getElementById('reportType');
  if (!typeEl) return;

  const type = typeEl.value;

  const ids = ['inputMonthly', 'inputYearly', 'inputRange', 'inputCustom'];

  ids.forEach(function(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('hidden');
    el.classList.remove('contents', 'grid', 'reports-subgrid');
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
      activeEl.classList.add('contents', 'reports-subgrid');
    }
  }

  if (shouldFetch) {
    fetchReport();
  }
}

// ==================
// TOGGLE JENIS LAPORAN
// ==================
window.toggleReportType = function () {
  applyReportTypeUI(true);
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
  // 1) SYNC: pasang layout & sembunyikan sub-filter non-aktif SEBELUM await / paint
  applyDefaultDateValues();
  setupReportsMobileLayout();
  applyReportTypeUI(false);

  // 2) Baru load data dari API
  await loadFilters();

  // 3) Re-apply (idempotent) setelah API selesai
  setupReportsMobileLayout();
  applyReportTypeUI(false);

  bindCustomDropdownTriggers();
  bindAutoCalculate();
  await fetchReport();
  startAutoRefresh();
}

init();