if (!requireAuth()) throw new Error('Not logged in');

// FUNGSI: Mengubah tanggal UTC ke format lokal YYYY-MM-DD (WIB)
function getLocalDateStr(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const OTA_COLORS = {
  airbnb:  { bg: '#FF5A5F', ui: '#FF5A5F', label: 'Airbnb' },
  booking: { bg: '#003580', ui: '#60A5FA', label: 'Booking.com' },
  agoda:   { bg: '#5B2C87', ui: '#C084FC', label: 'Agoda' },
  trip:    { bg: '#287DFA', ui: '#60A5FA', label: 'Trip.com' },
  manual:  { bg: '#64748B', ui: '#94A3B8', label: 'Manual' }
};

let allBookings = [];
let allProperties = [];
let allUnits = [];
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
// ANTI-FOUC REVEAL
// =========================================
function revealTotalPage() {
  if (window.__totalRevealed) return;
  window.__totalRevealed = true;

  requestAnimationFrame(function() {
    requestAnimationFrame(function() {
      document.documentElement.classList.remove('ph-page-loading');
    });
  });
}

// --- INJEKSI CSS PAGINATION + GLASS + FIX BOX TOTAL ---
if (!document.getElementById('pagination-css-fix')) {
  const style = document.createElement('style');
  style.id = 'pagination-css-fix';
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
      align-items: center !important;
      gap: 6px !important;
      margin: 0 !important;
      padding: 0 !important;
      z-index: 9999 !important;
      background: transparent !important;
      border: none !important;
      border-radius: 0 !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      box-shadow: none !important;
    }

    #paginationContainer button {
      pointer-events: auto !important;
      cursor: pointer !important;
      background: transparent !important;
      border: none !important;
    }

    #paginationContainer button:disabled {
      opacity: 0.55 !important;
      cursor: not-allowed !important;
    }

    #totalList {
      align-items: start !important;
    }

    #totalList > .total-card {
      box-sizing: border-box !important;
      height: 198px !important;
      min-height: 198px !important;
      max-height: 198px !important;
      padding: 12px !important;
      overflow: hidden !important;
      align-self: start !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: flex-start !important;
    }

    /* Trigger properti & unit — glass seragam + tinggi sama kayak halaman lain */
    #filterPropertyTrigger,
    #filterUnitTrigger {
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      gap: 8px !important;
      width: 200px !important;
      min-width: 200px !important;
      max-width: 200px !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
      padding: 10px 12px !important;
      min-height: 42px !important;
      height: 42px !important;
      font-size: 14px !important;
      font-weight: 600 !important;
      border-radius: 0.9rem !important;
      background: linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 100%) !important;
      border: 1px solid rgba(255,255,255,0.14) !important;
      backdrop-filter: blur(16px) saturate(170%) !important;
      -webkit-backdrop-filter: blur(16px) saturate(170%) !important;
      box-shadow:
        inset 0 1px 0 rgba(255,255,255,0.14),
        inset 0 -1px 0 rgba(0,0,0,0.45) !important;
      color: #F8FAFC !important;
      cursor: pointer !important;
      text-align: left !important;
    }

    #filterPropertyTrigger > span:first-child,
    #filterUnitTrigger > span:first-child {
      flex: 1 1 auto !important;
      min-width: 0 !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      white-space: nowrap !important;
      text-align: left !important;
    }

    #filterPropertyTrigger > span:last-child,
    #filterUnitTrigger > span:last-child {
      opacity: 0.6 !important;
      font-size: 10px !important;
      flex-shrink: 0 !important;
      line-height: 1 !important;
    }

    #summaryBadge {
      display: inline-flex !important;
      align-items: center !important;
      gap: 8px !important;
      padding: 8px 14px !important;
      border-radius: 9999px !important;
      background: linear-gradient(160deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.04) 100%) !important;
      border: 1px solid rgba(255,255,255,0.14) !important;
      backdrop-filter: blur(24px) saturate(180%) !important;
      -webkit-backdrop-filter: blur(24px) saturate(180%) !important;
      box-shadow:
        inset 0 1px 0 rgba(255,255,255,0.22),
        0 8px 24px rgba(0,0,0,0.45) !important;
      color: #E2E8F0 !important;
      font-size: 12px !important;
      font-weight: 700 !important;
      white-space: nowrap !important;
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

      #totalList > .total-card {
        height: 198px !important;
        min-height: 198px !important;
        max-height: 198px !important;
      }

      /* Baris filter jadi 1 baris: Properti | Unit | Total */
      .filter-divider {
        flex-direction: row !important;
        align-items: stretch !important;
        flex-wrap: nowrap !important;
        gap: 6px !important;
      }

      #filterPropertyTrigger,
      #filterUnitTrigger,
      #summaryBadge {
        flex: 1 1 0% !important;
        width: auto !important;
        min-width: 0 !important;
        max-width: none !important;
        height: 42px !important;
        min-height: 42px !important;
        max-height: 42px !important;
        padding: 0 10px !important;
        font-size: 12px !important;
        border-radius: 0.9rem !important;
        box-sizing: border-box !important;
        overflow: hidden !important;
      }

      #filterPropertyTrigger,
      #filterUnitTrigger {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
      }

      #summaryBadge {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 4px !important;
        white-space: nowrap !important;
        text-overflow: ellipsis !important;
      }

      #summaryBadge > span:last-child {
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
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

const now = new Date();
const currentMonth = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

document.getElementById('todayDate').textContent = 'Bulan ' + monthNames[now.getMonth()] + ' ' + now.getFullYear();

// =========================================
// TRIGGER PROPERTI
// =========================================
function enhancePropertySelect() {
  const select = document.getElementById('filterProperty');
  if (!select || document.getElementById('filterPropertyTrigger')) return;

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.id = 'filterPropertyTrigger';
  trigger.className = select.className;

  const label = document.createElement('span');
  label.id = 'filterPropertyLabel';

  const arrow = document.createElement('span');
  arrow.textContent = '▼';

  trigger.appendChild(label);
  trigger.appendChild(arrow);

  select.parentNode.insertBefore(trigger, select);
  select.style.display = 'none';

  updatePropertyTriggerLabel();

  trigger.addEventListener('click', function(e) {
    e.preventDefault();
    e.stopPropagation();

    const dropdown = document.getElementById('propertyPickerDropdown');

    if (dropdown && dropdown.style.display === 'block') {
      closePropertyDropdown();
      return;
    }

    closeUnitDropdown();
    openPropertyDropdown();
  });
}

function updatePropertyTriggerLabel() {
  const select = document.getElementById('filterProperty');
  const label = document.getElementById('filterPropertyLabel');

  if (!select || !label) return;

  const selected = select.options[select.selectedIndex];
  label.textContent = selected ? selected.textContent : 'Semua Properti';
}

// =========================================
// TRIGGER UNIT
// =========================================
function enhanceUnitSelect() {
  const select = document.getElementById('filterUnit');
  if (!select || document.getElementById('filterUnitTrigger')) return;

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.id = 'filterUnitTrigger';
  trigger.className = select.className;

  const label = document.createElement('span');
  label.id = 'filterUnitLabel';

  const arrow = document.createElement('span');
  arrow.textContent = '▼';

  trigger.appendChild(label);
  trigger.appendChild(arrow);

  select.parentNode.insertBefore(trigger, select);
  select.style.display = 'none';

  updateUnitTriggerLabel();

  trigger.addEventListener('click', function(e) {
    e.preventDefault();
    e.stopPropagation();

    const dropdown = document.getElementById('unitPickerDropdown');

    if (dropdown && dropdown.style.display === 'block') {
      closeUnitDropdown();
      return;
    }

    closePropertyDropdown();
    openUnitDropdown(currentUnitOptions);
  });
}

function updateUnitTriggerLabel() {
  const select = document.getElementById('filterUnit');
  const label = document.getElementById('filterUnitLabel');

  if (!select || !label) return;

  const selected = select.options[select.selectedIndex];
  label.textContent = selected ? selected.textContent : 'Semua Unit';
}

async function loadFilters() {
  try {
    const props = await apiFetch('/api/properties');
    allProperties = props.data || [];

    const selectProp = document.getElementById('filterProperty');

    selectProp.innerHTML = '<option value="">Semua Properti</option>';

    allProperties.forEach(function(p) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      selectProp.appendChild(opt);
    });

    const units = await apiFetch('/api/units');
    allUnits = units.data || [];
    currentUnitOptions = allUnits;

    createPropertyDropdown();
    createUnitDropdown();
    enhancePropertySelect();
    enhanceUnitSelect();

    selectProp.addEventListener('change', function() {
      currentPage = 1;
      updatePropertyTriggerLabel();
      closePropertyDropdown();
      updateUnitOptions(false);
      renderList();
    });

    document.getElementById('filterUnit').addEventListener('change', function() {
      currentPage = 1;
      updateUnitTriggerLabel();
      renderList();
    });

    updatePropertyTriggerLabel();
    updateUnitTriggerLabel();

  } catch (err) {
    console.error('loadFilters:', err);
  }
}

// =========================================
// DROPDOWN PROPERTY (GLASS)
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
    background: linear-gradient(165deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.06) 100%);
    border: 1px solid rgba(255,255,255,0.16);
    border-radius: 16px;
    padding: 8px;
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
  `;

  const pinned = document.createElement('div');
  pinned.id = 'propertyPickerPinned';
  pinned.style.cssText = `
    background: transparent;
    border-bottom: 1px solid rgba(255,255,255,0.10);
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
    background: transparent;
    scrollbar-width: none;
    -ms-overflow-style: none;
  `;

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
    const trigger = document.getElementById('filterPropertyTrigger');
    const select = document.getElementById('filterProperty');

    if (
      !dropdown.contains(event.target) &&
      (!trigger || !trigger.contains(event.target)) &&
      (!select || !select.contains(event.target))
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

function openPropertyDropdown() {
  createPropertyDropdown();

  const dropdown = document.getElementById('propertyPickerDropdown');
  const list = document.getElementById('propertyPickerList');
  const pinned = document.getElementById('propertyPickerPinned');
  const trigger = document.getElementById('filterPropertyTrigger');
  const propSelect = document.getElementById('filterProperty');

  if (!dropdown || !list || !pinned || !propSelect) return;

  const anchor = trigger || propSelect;
  const rect = anchor.getBoundingClientRect();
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
      border-radius: 10px;
      color: #F1F5F9;
      background-color: ${isSelected ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.04)'};
      font-size: 13px;
      font-weight: ${isSelected ? '700' : '500'};
      cursor: pointer;
      border: 1px solid ${isSelected ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.04)'};
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      box-shadow: ${isSelected ? 'inset 0 1px 0 rgba(255,255,255,0.20)' : 'none'};
      transition: background-color .15s ease, border-color .15s ease;
    `;

    button.addEventListener('mouseenter', function() {
      button.style.backgroundColor = 'rgba(255,255,255,0.12)';
      button.style.borderColor = 'rgba(255,255,255,0.14)';
    });

    button.addEventListener('mouseleave', function() {
      const selNow = propSelect.value === value;
      button.style.backgroundColor =
        selNow ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.04)';
      button.style.borderColor =
        selNow ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.04)';
    });

    button.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();

      propSelect.value = value;
      updatePropertyTriggerLabel();
      closePropertyDropdown();

      propSelect.dispatchEvent(new Event('change', { bubbles: true }));

      if (value !== '') {
        const filteredUnits = allUnits.filter(function(u) {
          return String(u.propertyId) === String(value);
        });

        setTimeout(function() {
          openUnitDropdown(filteredUnits);
        }, 100);
      }
    });

    container.appendChild(button);
  }

  addOptionTo(pinned, 'Semua Property', '');

  allProperties.forEach(function(p) {
    addOptionTo(list, p.name, String(p.id));
  });

  dropdown.style.width = dropdownWidth + 'px';
  dropdown.style.left = left + 'px';
  dropdown.style.top = top + 'px';
  dropdown.style.display = 'flex';

  const dropdownHeight = dropdown.getBoundingClientRect().height;

  if (top + dropdownHeight > window.innerHeight - 10) {
    top = rect.top - dropdownHeight - 8;
    if (top < 10) top = 10;
    dropdown.style.top = top + 'px';
  }
}

// =========================================
// DROPDOWN UNIT (GLASS)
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
    background: linear-gradient(165deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.06) 100%);
    border: 1px solid rgba(255,255,255,0.16);
    border-radius: 16px;
    padding: 8px;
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
  `;

  const pinned = document.createElement('div');
  pinned.id = 'unitPickerPinned';
  pinned.style.cssText = `
    background: transparent;
    border-bottom: 1px solid rgba(255,255,255,0.10);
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
    background: transparent;
    scrollbar-width: none;
    -ms-overflow-style: none;
  `;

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
    const trigger = document.getElementById('filterUnitTrigger');
    const select = document.getElementById('filterUnit');
    const propTrigger = document.getElementById('filterPropertyTrigger');
    const propDropdown = document.getElementById('propertyPickerDropdown');

    if (
      !dropdown.contains(event.target) &&
      (!trigger || !trigger.contains(event.target)) &&
      (!select || !select.contains(event.target)) &&
      (!propTrigger || !propTrigger.contains(event.target)) &&
      (!propDropdown || !propDropdown.contains(event.target))
    ) {
      closeUnitDropdown();
    }
  });

  window.addEventListener('resize', closeUnitDropdown);
}

function closeUnitDropdown() {
  const dropdown = document.getElementById('unitPickerDropdown');
  if (dropdown) dropdown.style.display = 'none';
}

function openUnitDropdown(units) {
  createUnitDropdown();

  const dropdown = document.getElementById('unitPickerDropdown');
  const list = document.getElementById('unitPickerList');
  const pinned = document.getElementById('unitPickerPinned');
  const unitSelect = document.getElementById('filterUnit');
  const trigger = document.getElementById('filterUnitTrigger');

  if (!dropdown || !list || !pinned || !unitSelect) return;

  units = units || [];

  const anchor = trigger || unitSelect;
  const rect = anchor.getBoundingClientRect();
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
      border-radius: 10px;
      color: #F1F5F9;
      background-color: ${isSelected ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.04)'};
      font-size: 13px;
      font-weight: ${isSelected ? '700' : '500'};
      cursor: pointer;
      border: 1px solid ${isSelected ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.04)'};
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      box-shadow: ${isSelected ? 'inset 0 1px 0 rgba(255,255,255,0.20)' : 'none'};
      transition: background-color .15s ease, border-color .15s ease;
    `;

    button.addEventListener('mouseenter', function() {
      button.style.backgroundColor = 'rgba(255,255,255,0.12)';
      button.style.borderColor = 'rgba(255,255,255,0.14)';
    });

    button.addEventListener('mouseleave', function() {
      const selNow = unitSelect.value === value;
      button.style.backgroundColor =
        selNow ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.04)';
      button.style.borderColor =
        selNow ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.04)';
    });

    button.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();

      unitSelect.value = value;
      updateUnitTriggerLabel();
      closeUnitDropdown();

      unitSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });

    container.appendChild(button);
  }

  addOptionTo(pinned, 'Semua Unit', '');

  units.forEach(function(u) {
    addOptionTo(list, 'Unit ' + u.name, String(u.id));
  });

  dropdown.style.width = dropdownWidth + 'px';
  dropdown.style.left = left + 'px';
  dropdown.style.top = top + 'px';
  dropdown.style.display = 'block';

  const dropdownHeight = dropdown.getBoundingClientRect().height;

  if (top + dropdownHeight > window.innerHeight - 10) {
    top = rect.top - dropdownHeight - 8;
    if (top < 10) top = 10;
    dropdown.style.top = top + 'px';
  }
}

window.updateUnitOptions = function(showDropdown = false) {
  const propId = document.getElementById('filterProperty').value;
  const unitSelect = document.getElementById('filterUnit');

  unitSelect.innerHTML = '<option value="">Semua Unit</option>';

  const filtered = propId
    ? allUnits.filter(function(u) {
        return String(u.propertyId) === propId;
      })
    : allUnits;

  currentUnitOptions = filtered;

  filtered.forEach(function(u) {
    const opt = document.createElement('option');
    opt.value = u.id;
    opt.textContent = 'Unit ' + u.name;
    unitSelect.appendChild(opt);
  });

  unitSelect.value = '';
  updateUnitTriggerLabel();

  if (showDropdown && propId) {
    openUnitDropdown(filtered);
  } else {
    closeUnitDropdown();
  }
};

async function loadBookings() {
  try {
    const res = await apiFetch('/api/bookings');
    allBookings = res.data || [];
    renderList();
    revealTotalPage();
  } catch (err) {
    console.error(err);
    revealTotalPage();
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

function renderList() {
  const filterProp = document.getElementById('filterProperty').value;
  const filterUnit = document.getElementById('filterUnit').value;
  const container = document.getElementById('totalList');
  const summaryBadge = document.getElementById('summaryBadge');

  // FILTER: HANYA BULAN INI & GUNAKAN WIB
  const list = allBookings.filter(function(b) {
    if (b.status === 'cancelled') return false;

    const bCheckIn = getLocalDateStr(b.checkIn);
    if (bCheckIn.slice(0, 7) !== currentMonth) return false;

    if (filterProp) {
      const unit = allUnits.find(u => u.id === b.unitId);
      if (!unit || String(unit.propertyId) !== filterProp) return false;
    }

    if (filterUnit && String(b.unitId) !== filterUnit) return false;

    return true;
  });

  list.sort((a, b) => new Date(a.checkIn) - new Date(b.checkIn));

  summaryBadge.innerHTML =
    '<span style="display:inline-block;width:8px;height:8px;border-radius:9999px;background:#818CF8;box-shadow:0 0 10px rgba(129,140,248,0.75);"></span>' +
    '<span>Total: ' + list.length + ' booking</span>';

  if (list.length === 0) {
    currentPage = 1;

    container.innerHTML =
      '<div class="col-span-full text-center py-10 text-slate-400 font-semibold" style="background:linear-gradient(160deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%); border:1px solid rgba(255,255,255,0.10); border-radius:20px;">Tidak ada booking untuk bulan ini.</div>';

    renderPagination(1);
    return;
  }

  const totalPages = Math.ceil(list.length / itemsPerPage);

  if (currentPage > totalPages) currentPage = totalPages;
  if (currentPage < 1) currentPage = 1;

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedList = list.slice(startIndex, endIndex);

  container.innerHTML = paginatedList.map(function(b) {
    const color = OTA_COLORS[b.source] || OTA_COLORS.manual;
    const uiColor = color.ui || color.bg;
    const unitName = (b.unit && b.unit.name) || '-';
    const guest = b.guestName || 'Tamu ' + color.label;
    const nights = hitungMalam(b.checkIn, b.checkOut);
    const ci = formatDate(b.checkIn);
    const co = formatDate(b.checkOut);

    let statusText = 'BOOKED';

    if (b.status === 'checked_in') statusText = 'STAY';
    else if (b.status === 'checked_out') statusText = 'CHECK OUT';
    else if (getLocalDateStr(b.checkIn) > getLocalDateStr(now)) statusText = 'UPCOMING';

    return '<div class="total-card p-3 flex flex-col overflow-hidden" style="background:linear-gradient(160deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.035) 50%, rgba(255,255,255,0.07) 100%); border:1px solid rgba(255,255,255,0.14); border-radius:24px; box-shadow: inset 0 1px 0 rgba(255,255,255,0.24), inset 1px 0 0 rgba(255,255,255,0.10), inset -1px 0 0 rgba(255,255,255,0.08), inset 0 -1px 0 rgba(0,0,0,0.55), 0 20px 50px rgba(0,0,0,0.60), 0 8px 20px rgba(0,0,0,0.45); backdrop-filter: blur(44px) saturate(190%); -webkit-backdrop-filter: blur(44px) saturate(190%); box-sizing:border-box; height:198px; min-height:198px; max-height:198px; justify-content:flex-start;">' +

      '<div class="flex items-center justify-between" style="margin-bottom:8px; gap:6px;">' +
        '<div class="flex items-center gap-2 min-w-0">' +
          '<div class="w-6 h-6 rounded-full flex items-center justify-center text-white font-bold text-[9px] shrink-0" style="background:' + uiColor + '">' + color.label.substring(0,2) + '</div>' +
          '<span class="font-extrabold text-sm tracking-wide truncate" style="color: ' + uiColor + ' !important;">' + color.label + '</span>' +
        '</div>' +
        '<div class="font-bold text-[10px] px-2 py-1 rounded truncate max-w-[120px]" style="background:rgba(255,255,255,0.10); border:1px solid rgba(255,255,255,0.14); color:#F8FAFC;">' + unitName + '</div>' +
      '</div>' +

      '<div class="flex flex-col gap-1">' +
        '<div class="flex justify-between items-center text-xs text-slate-300 gap-2"><span class="shrink-0">Guest</span><span class="font-bold text-white truncate max-w-[140px]">' + guest + '</span></div>' +
        '<div class="flex justify-between text-xs text-slate-300"><span>Night</span><span class="font-bold text-white">' + nights + ' malam</span></div>' +
        '<div class="flex justify-between text-xs"><span style="color:#34D399 !important; font-weight:bold;">Check In</span><span style="color:#34D399 !important; font-weight:bold;">' + ci + '</span></div>' +
        '<div class="flex justify-between text-xs"><span style="color:#FB7185 !important; font-weight:bold;">Check Out</span><span style="color:#FB7185 !important; font-weight:bold;">' + co + '</span></div>' +
      '</div>' +

      '<div style="margin-top:auto; border-top:1px solid rgba(255,255,255,0.10); padding-top:6px;">' +
        '<div class="text-slate-400 text-[10px] font-semibold" style="margin-bottom:2px; line-height:1.2;">Status</div>' +
        '<div style="display:flex; align-items:center; justify-content:space-between; width:100%; min-height:18px; box-sizing:border-box; flex-wrap:nowrap; overflow:visible;">' +
          '<span class="font-bold text-xs uppercase" style="color:#A5B4FC !important; line-height:1.2; display:inline-block;">' + statusText + '</span>' +
        '</div>' +
      '</div>' +

    '</div>';
  }).join('');

  renderPagination(totalPages || 1);
}

// === FUNGSI PAGINATION ===
function renderPagination(totalPages) {
  const listContainer = document.getElementById('totalList');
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

  html += `<button type="button" onclick="changePage(${currentPage - 1})" ${prevDisabled ? 'disabled' : ''} class="px-2 py-1 text-xs transition disabled:opacity-40 disabled:cursor-not-allowed" style="color:${prevDisabled ? '#64748B' : '#CBD5E1'};">Prev</button>`;

  const maxVisible = 3;
  let startPage = Math.max(1, currentPage - 1);
  let endPage = Math.min(pages, startPage + maxVisible - 1);

  if (endPage - startPage + 1 < maxVisible) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  for (let i = startPage; i <= endPage; i++) {
    const isActive = currentPage === i;

    html += `<button type="button" onclick="changePage(${i})" class="w-6 h-6 flex items-center justify-center text-xs transition" style="color:${isActive ? '#67E8F9' : '#94A3B8'}; font-weight:${isActive ? '800' : '600'};">${i}</button>`;
  }

  const nextDisabled = currentPage === pages;

  html += `<button type="button" onclick="changePage(${currentPage + 1})" ${nextDisabled ? 'disabled' : ''} class="px-2 py-1 text-xs transition disabled:opacity-40 disabled:cursor-not-allowed" style="color:${nextDisabled ? '#64748B' : '#CBD5E1'};">Next</button>`;

  paginationContainer.innerHTML = html;
}

window.changePage = function(page) {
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

// Pasang trigger custom synchronous (sebelum API) biar gak ada kedip native select
createPropertyDropdown();
createUnitDropdown();
enhancePropertySelect();
enhanceUnitSelect();

// Buka kunci halaman begitu UI custom siap
revealTotalPage();
setTimeout(revealTotalPage, 1000);

init();