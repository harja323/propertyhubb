if (!requireAuth()) throw new Error('Not logged in');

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

const now = new Date();
const todayStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

document.getElementById('todayDate').textContent =
  dayNames[now.getDay()] + ', ' + now.getDate() + ' ' + monthNames[now.getMonth()] + ' ' + now.getFullYear();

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
function revealCheckoutPage() {
  if (window.__checkoutRevealed) return;
  window.__checkoutRevealed = true;

  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      document.documentElement.classList.remove('ph-page-loading');
    });
  });
}

// =========================================
// INJEKSI CSS PAGINATION + GLASS + FIX BOX CHECKOUT
// =========================================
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

    #checkoutList {
      align-items: start !important;
    }

    #checkoutList > .checkout-card {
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

      #checkoutList > .checkout-card {
        height: 198px !important;
        min-height: 198px !important;
        max-height: 198px !important;
      }

      #filterPropertyTrigger,
      #filterUnitTrigger {
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100% !important;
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
// DROPDOWN PROPERTY + TRIGGER (GLASS)
// =========================================
function createPropertyDropdown() {
  if (document.getElementById('propertyPickerDropdown')) return;

  const select = document.getElementById('filterProperty');
  if (!select || document.getElementById('filterPropertyTrigger')) return;

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.id = 'filterPropertyTrigger';
  trigger.className = select.className;

  const label = document.createElement('span');
  label.id = 'filterPropertyTriggerLabel';
  label.textContent = select.options[select.selectedIndex]?.text || 'Semua Properti';

  const arrow = document.createElement('span');
  arrow.textContent = '▼';

  trigger.appendChild(label);
  trigger.appendChild(arrow);

  select.parentNode.insertBefore(trigger, select);
  select.style.display = 'none';

  const dropdown = document.createElement('div');
  dropdown.id = 'propertyPickerDropdown';

  dropdown.style.cssText = `
    display: none;
    position: fixed;
    width: auto;
    max-height: 300px;
    flex-direction: column;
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
    overflow: hidden;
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

  trigger.addEventListener('click', function(event) {
    event.preventDefault();
    event.stopPropagation();

    const isOpen = dropdown.style.display === 'flex';
    closeUnitDropdown();

    if (isOpen) {
      closePropertyDropdown();
    } else {
      openPropertyDropdown();
    }
  });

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

function updatePropertyTriggerLabel() {
  const select = document.getElementById('filterProperty');
  const label = document.getElementById('filterPropertyTriggerLabel');

  if (!select || !label) return;

  label.textContent =
    select.options[select.selectedIndex]?.text || 'Semua Properti';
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
  const select = document.getElementById('filterProperty');

  if (!dropdown || !list || !pinned || !trigger || !select) return;

  pinned.innerHTML = '';
  list.innerHTML = '';

  const rect = trigger.getBoundingClientRect();
  const dropdownWidth = rect.width;

  let left = rect.left;
  let top = rect.bottom + 8;

  if (left + dropdownWidth > window.innerWidth - 10) {
    left = window.innerWidth - dropdownWidth - 10;
  }

  left = Math.max(10, left);

  dropdown.style.width = dropdownWidth + 'px';
  dropdown.style.left = left + 'px';
  dropdown.style.top = top + 'px';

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
      const selNow = select.value === value;
      button.style.backgroundColor =
        selNow ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.04)';
      button.style.borderColor =
        selNow ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.04)';
    });

    button.addEventListener('click', function(event) {
      event.preventDefault();
      event.stopPropagation();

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

  addOptionTo(pinned, 'Semua Property', '');

  Array.from(select.options)
    .filter(function(option) {
      return option.value !== '';
    })
    .forEach(function(option) {
      addOptionTo(list, option.textContent, option.value);
    });

  dropdown.style.display = 'flex';

  const actualHeight = dropdown.getBoundingClientRect().height;

  if (top + actualHeight > window.innerHeight - 10) {
    top = rect.top - actualHeight - 8;
    if (top < 10) top = 10;
    dropdown.style.top = top + 'px';
  }
}

// =========================================
// UNIT DROPDOWN + TRIGGER (GLASS)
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
    const propertyTrigger = document.getElementById('filterPropertyTrigger');
    const propertyDropdown = document.getElementById('propertyPickerDropdown');
    const unitTrigger = document.getElementById('filterUnitTrigger');
    const unitSelect = document.getElementById('filterUnit');

    if (
      !dropdown.contains(event.target) &&
      !(unitTrigger && unitTrigger.contains(event.target)) &&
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
  if (dropdown) dropdown.style.display = 'none';
}

function updateUnitTriggerLabel() {
  const select = document.getElementById('filterUnit');
  const label = document.getElementById('filterUnitTriggerLabel');

  if (!select || !label) return;

  label.textContent =
    select.options[select.selectedIndex]?.text || 'Semua Unit';
}

function enhanceUnitSelect() {
  const select = document.getElementById('filterUnit');
  if (!select || document.getElementById('filterUnitTrigger')) return;

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.id = 'filterUnitTrigger';
  trigger.className = select.className;

  const label = document.createElement('span');
  label.id = 'filterUnitTriggerLabel';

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

  dropdown.style.width = dropdownWidth + 'px';
  dropdown.style.left = left + 'px';
  dropdown.style.top = top + 'px';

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

    button.addEventListener('click', function(event) {
      event.preventDefault();
      event.stopPropagation();

      unitSelect.value = value;
      updateUnitTriggerLabel();
      closeUnitDropdown();
      currentPage = 1;
      renderList();
    });

    container.appendChild(button);
  }

  addOptionTo(pinned, 'Semua Unit', '');

  units.forEach(function(u) {
    addOptionTo(list, 'Unit ' + u.name, String(u.id));
  });

  dropdown.style.display = 'block';

  const actualHeight = dropdown.getBoundingClientRect().height;

  if (top + actualHeight > window.innerHeight - 10) {
    top = Math.max(10, window.innerHeight - actualHeight - 10);
    dropdown.style.top = top + 'px';
  }
}

// =========================================
// LOAD FILTERS
// =========================================
async function loadFilters() {
  try {
    const props = await apiFetch('/api/properties');
    allProperties = props.data || [];

    const allowedPropIds = allProperties.map(p => String(p.id));

    const selectProp = document.getElementById('filterProperty');

    allProperties.forEach(function(p) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      selectProp.appendChild(opt);
    });

    const units = await apiFetch('/api/units');

    allUnits = (units.data || []).filter(function(u) {
      return allowedPropIds.includes(String(u.propertyId));
    });

    currentUnitOptions = allUnits;

    createPropertyDropdown();
    createUnitDropdown();
    enhanceUnitSelect();

    selectProp.addEventListener('change', function() {
      currentPage = 1;
      updatePropertyTriggerLabel();
      closePropertyDropdown();
      updateUnitOptions();
      renderList();
    });

    const unitSelect = document.getElementById('filterUnit');

    unitSelect.addEventListener('pointerdown', function(event) {
      event.preventDefault();
      event.stopPropagation();

      closePropertyDropdown();
      openUnitDropdown(currentUnitOptions);
    });

    unitSelect.addEventListener('click', function(event) {
      event.preventDefault();
      event.stopPropagation();

      openUnitDropdown(currentUnitOptions);
    });

    unitSelect.addEventListener('change', function() {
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
// UPDATE UNIT OPTIONS
// =========================================
window.updateUnitOptions = function(showDropdown = true) {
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
  currentUnitOptions = filtered;
  updateUnitTriggerLabel();

  if (showDropdown && propId) {
    openUnitDropdown(filtered);
  } else {
    closeUnitDropdown();
  }
};

// =========================================
// LOAD BOOKINGS
// =========================================
async function loadBookings() {
  try {
    const res = await apiFetch('/api/bookings');
    allBookings = res.data || [];
    renderList();
    revealCheckoutPage();
  } catch (err) {
    console.error(err);
    revealCheckoutPage();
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

// =========================================
// CEK BOOKING ESTAFET
// =========================================
function isEstafet(booking) {
  const checkoutDate = String(booking.checkOut || '').slice(0, 10);
  if (!booking.unitId || !checkoutDate) return false;

  return allBookings.some(function(next) {
    return (
      String(next.id) !== String(booking.id) &&
      String(next.unitId) === String(booking.unitId) &&
      String(next.checkIn || '').slice(0, 10) === checkoutDate &&
      next.status !== 'cancelled'
    );
  });
}

// =========================================
// RENDER LIST
// =========================================
function renderList() {
  const filterProp = document.getElementById('filterProperty').value;
  const filterUnit = document.getElementById('filterUnit').value;
  const container = document.getElementById('checkoutList');
  const summaryBadge = document.getElementById('summaryBadge');

  const list = allBookings.filter(function(b) {
    if (String(b.checkOut || '').slice(0, 10) !== todayStr) return false;
    if (b.status === 'cancelled') return false;

    if (filterProp) {
      const unit = allUnits.find(u => String(u.id) === String(b.unitId));
      if (!unit || String(unit.propertyId) !== filterProp) return false;
    }

    if (filterUnit && String(b.unitId) !== filterUnit) return false;

    return true;
  });

  list.sort((a, b) =>
    (a.unit && a.unit.name || '').localeCompare(b.unit && b.unit.name || '')
  );

  summaryBadge.innerHTML =
    '<span style="display:inline-block;width:8px;height:8px;border-radius:9999px;background:#FB7185;box-shadow:0 0 10px rgba(251,113,133,0.75);"></span>' +
    '<span>Total: ' + list.length + ' tamu</span>';

  if (list.length === 0) {
    currentPage = 1;

    container.innerHTML =
      '<div class="col-span-full text-center py-10 text-slate-400 font-semibold" style="background:linear-gradient(160deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%); border:1px solid rgba(255,255,255,0.10); border-radius:20px;">' +
        '<svg class="w-16 h-16 mx-auto mb-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>' +
        '<p class="font-semibold">Belum ada tamu yang check-out hari ini</p>' +
        '<p class="text-xs text-slate-500 mt-1">' +
          (filterProp || filterUnit
            ? 'Coba pilih "Semua Properti" atau "Semua Unit"'
            : 'Semua properti sudah kosong untuk hari ini') +
        '</p>' +
      '</div>';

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

    let statusText = 'CHECK OUT';
    if (b.status === 'checked_out') statusText = 'CHECKED OUT';

    const estafet = isEstafet(b);

    return '<div class="checkout-card p-3 flex flex-col overflow-hidden" style="background:linear-gradient(160deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.035) 50%, rgba(255,255,255,0.07) 100%); border:1px solid rgba(255,255,255,0.14); border-radius:24px; box-shadow: inset 0 1px 0 rgba(255,255,255,0.24), inset 1px 0 0 rgba(255,255,255,0.10), inset -1px 0 0 rgba(255,255,255,0.08), inset 0 -1px 0 rgba(0,0,0,0.55), 0 20px 50px rgba(0,0,0,0.60), 0 8px 20px rgba(0,0,0,0.45); backdrop-filter: blur(44px) saturate(190%); -webkit-backdrop-filter: blur(44px) saturate(190%); box-sizing:border-box; height:198px; min-height:198px; max-height:198px; justify-content:flex-start;">' +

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
          '<span style="color:#FB7185; font-weight:bold; font-size:10px; white-space:nowrap; line-height:1.2; visibility:' + (estafet ? 'visible' : 'hidden') + ';">ESTAFET</span>' +
        '</div>' +
      '</div>' +

    '</div>';
  }).join('');

  renderPagination(totalPages || 1);
}

// =========================================
// PAGINATION
// =========================================
function renderPagination(totalPages) {
  const listContainer = document.getElementById('checkoutList');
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
enhanceUnitSelect();

// Buka kunci halaman begitu UI custom siap
revealCheckoutPage();
setTimeout(revealCheckoutPage, 1000);

init();