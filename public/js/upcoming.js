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
let datePicker = null;
let currentUnitOptions = [];

let currentPage = 1;
let itemsPerPage = 12;

const POPUP_GAP = 8;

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
function revealUpcomingPage() {
  if (window.__upcomingRevealed) return;
  window.__upcomingRevealed = true;

  requestAnimationFrame(function() {
    requestAnimationFrame(function() {
      document.documentElement.classList.remove('ph-page-loading');
    });
  });
}

// =========================================
// INJEKSI CSS PAGINATION + GLASS + FIX BOX UPCOMING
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
      -webkit-text-size-adjust: 100% !important;
      text-size-adjust: 100% !important;
    }

    main {
      position: relative !important;
      min-height: calc(100vh - 73px) !important;
      min-height: calc(100dvh - 73px) !important;
      padding-bottom: 90px !important;
    }

    /* ============================================
       FIX: KOLOM TANGGAL JANGAN MENIMPA HEADER SAAT SCROLL
       ============================================ */
    header,
    .header,
    .app-header,
    .topbar,
    .navbar,
    nav[role="banner"],
    #header,
    #topbar {
      z-index: 900 !important;
    }

    #datePicker,
    #datePicker.flatpickr-input,
    .flatpickr-input,
    input.flatpickr-input,
    input.flatpickr-input.form-control,
    input.flatpickr-input.input,
    .flatpickr-wrapper {
      position: static !important;
      z-index: auto !important;
      isolation: auto !important;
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

    #upcomingList {
      align-items: start !important;
    }

    #upcomingList > .upcoming-card {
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

    #datePicker,
    #datePicker.flatpickr-input,
    .flatpickr-input,
    input.flatpickr-input,
    input.flatpickr-input.form-control,
    input.flatpickr-input.input {
      background: transparent !important;
      background-color: transparent !important;
      background-image: none !important;
      border: none !important;
      box-shadow: none !important;
      outline: none !important;
      color: #F8FAFC !important;
      -webkit-text-fill-color: #F8FAFC !important;
      padding: 0 !important;
      height: auto !important;
      border-radius: 0 !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
    }

    #datePicker::placeholder,
    .flatpickr-input::placeholder {
      color: rgba(248,250,252,0.45) !important;
    }

    .flatpickr-calendar {
      background: linear-gradient(165deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.06) 100%) !important;
      border: 1px solid rgba(255,255,255,0.16) !important;
      border-radius: 18px !important;
      backdrop-filter: blur(34px) saturate(190%) !important;
      -webkit-backdrop-filter: blur(34px) saturate(190%) !important;
      box-shadow:
        inset 0 1px 0 rgba(255,255,255,0.24),
        inset 0 -1px 0 rgba(0,0,0,0.50),
        0 20px 50px rgba(0,0,0,0.70) !important;
      color: #E2E8F0 !important;
      box-sizing: border-box !important;
      color-scheme: dark !important;
      z-index: 9999999 !important;
    }

    .flatpickr-calendar.arrowTop:before,
    .flatpickr-calendar.arrowTop:after,
    .flatpickr-calendar.arrowBottom:before,
    .flatpickr-calendar.arrowBottom:after {
      display: none !important;
    }

    /* ============================================
       FLATPICKR HEADER — BULAN KIRI, TAHUN KANAN
       ============================================ */
    .flatpickr-months {
      display: flex !important;
      align-items: center !important;
      height: 40px !important;
      padding: 4px 6px 0 6px !important;
      box-sizing: border-box !important;
      background: transparent !important;
    }

    .flatpickr-months .flatpickr-prev-month,
    .flatpickr-months .flatpickr-next-month {
      position: static !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      width: 30px !important;
      height: 30px !important;
      padding: 0 !important;
      margin: 0 !important;
      flex: 0 0 30px !important;
      color: #E2E8F0 !important;
      fill: #E2E8F0 !important;
      background: transparent !important;
      border-radius: 8px !important;
    }

    .flatpickr-months .flatpickr-prev-month:hover,
    .flatpickr-months .flatpickr-next-month:hover {
      background: rgba(255,255,255,0.08) !important;
    }

    .flatpickr-months .flatpickr-prev-month svg,
    .flatpickr-months .flatpickr-next-month svg {
      width: 14px !important;
      height: 14px !important;
      fill: #E2E8F0 !important;
    }

    .flatpickr-months .flatpickr-month {
      flex: 1 1 auto !important;
      min-width: 0 !important;
      height: 30px !important;
      display: flex !important;
      align-items: center !important;
      overflow: visible !important;
      background: transparent !important;
      color: #E2E8F0 !important;
    }

    .flatpickr-current-month {
      position: static !important;
      left: auto !important;
      width: 100% !important;
      height: 30px !important;
      padding: 0 6px !important;
      margin: 0 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      gap: 6px !important;
      font-size: 14px !important;
      font-weight: 700 !important;
      line-height: 1 !important;
      color: #E2E8F0 !important;
      box-sizing: border-box !important;
    }

    .flatpickr-current-month span.cur-month {
      position: static !important;
      display: inline-block !important;
      flex: 0 0 auto !important;
      width: auto !important;
      font-size: 14px !important;
      font-weight: 700 !important;
      color: #E2E8F0 !important;
      margin: 0 !important;
      padding: 0 !important;
      background: transparent !important;
      border: none !important;
      overflow: visible !important;
      text-overflow: clip !important;
      white-space: nowrap !important;
    }

    .flatpickr-current-month .numInputWrapper {
      position: static !important;
      flex: 0 0 auto !important;
      width: auto !important;
      margin: 0 !important;
      padding: 0 !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: flex-end !important;
      background: transparent !important;
      border: none !important;
    }

    .flatpickr-current-month input.cur-year {
      -webkit-appearance: none !important;
      appearance: none !important;
      font-size: 14px !important;
      font-weight: 700 !important;
      color: #E2E8F0 !important;
      -webkit-text-fill-color: #E2E8F0 !important;
      background: transparent !important;
      background-color: transparent !important;
      border: none !important;
      outline: none !important;
      box-shadow: none !important;
      padding: 0 !important;
      margin: 0 !important;
      height: 24px !important;
      width: 46px !important;
      text-align: right !important;
      line-height: 24px !important;
      cursor: default !important;
    }

    .flatpickr-current-month .numInputWrapper span.arrowUp,
    .flatpickr-current-month .numInputWrapper span.arrowDown {
      display: none !important;
    }

    /* Fallback kalau dropdown bulan masih dipakai */
    .flatpickr-current-month .flatpickr-monthDropdown-months {
      background: transparent !important;
      border: none !important;
      color: #E2E8F0 !important;
      font-size: 14px !important;
      font-weight: 700 !important;
      padding: 0 !important;
      height: auto !important;
      min-width: 0 !important;
      flex: 1 1 auto !important;
    }

    .flatpickr-weekdays {
      background: transparent !important;
    }

    .flatpickr-weekday {
      color: #94A3B8 !important;
      font-weight: 700 !important;
    }

    .flatpickr-day {
      color: #E2E8F0 !important;
      border-radius: 10px !important;
      border-color: transparent !important;
    }

    .flatpickr-day:hover,
    .flatpickr-day:focus {
      background: rgba(255,255,255,0.10) !important;
      border-color: rgba(255,255,255,0.14) !important;
    }

    .flatpickr-day.selected,
    .flatpickr-day.startRange,
    .flatpickr-day.endRange,
    .flatpickr-day.selected:hover,
    .flatpickr-day.startRange:hover,
    .flatpickr-day.endRange:hover {
      background: rgba(99,102,241,0.65) !important;
      border-color: rgba(129,140,248,0.85) !important;
      color: #FFFFFF !important;
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.25) !important;
    }

    .flatpickr-day.inRange {
      background: rgba(99,102,241,0.20) !important;
      border-color: transparent !important;
      box-shadow: none !important;
    }

    .flatpickr-day.today {
      border-color: rgba(255,255,255,0.30) !important;
    }

    .flatpickr-day.today:hover {
      background: rgba(255,255,255,0.10) !important;
    }

    .flatpickr-day.prevMonthDay,
    .flatpickr-day.nextMonthDay {
      color: #475569 !important;
    }

    .flatpickr-day.flatpickr-disabled {
      color: #334155 !important;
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

      #upcomingList > .upcoming-card {
        height: 198px !important;
        min-height: 198px !important;
        max-height: 198px !important;
      }

      #filterPropertyTrigger,
      #filterUnitTrigger {
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100% !important;
        font-size: 10px !important;
      }

      #datePicker,
      #datePicker.flatpickr-input,
      .flatpickr-input,
      input.flatpickr-input,
      input.flatpickr-input.form-control,
      input.flatpickr-input.input {
        font-size: 10px !important;
      }

      body .flatpickr-calendar.fp-upcoming-mobile,
      body .flatpickr-calendar.fp-upcoming-mobile.open {
        position: fixed !important;
        left: 10px !important;
        top: 10px !important;
        right: auto !important;
        bottom: auto !important;
        transform: translateX(-35px) !important;
        width: 90vw !important;
        max-width: 320px !important;
        margin: 0 !important;
        z-index: 9999999 !important;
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
// FIX STACKING KOLOM TANGGAL
// =========================================
function fixDatePillStacking() {
  if (!datePicker) return;

  const inputs = [
    datePicker.altInput,
    datePicker.input,
    document.getElementById('datePicker')
  ];

  inputs.forEach(function(el) {
    if (!el) return;
    el.style.setProperty('position', 'static', 'important');
    el.style.setProperty('z-index', 'auto', 'important');

    if (
      el.parentElement &&
      el.parentElement.classList &&
      el.parentElement.classList.contains('flatpickr-wrapper')
    ) {
      el.parentElement.style.setProperty('position', 'static', 'important');
      el.parentElement.style.setProperty('z-index', 'auto', 'important');
    }
  });

  const anchor = getDateAnchorElement();
  if (anchor) {
    anchor.style.setProperty('position', 'static', 'important');
    anchor.style.setProperty('z-index', 'auto', 'important');
  }

  // Pastikan header berada di atas kolom tanggal
  const header = document.querySelector(
    'header, .app-header, .topbar, .navbar, nav[role="banner"], #header, #topbar'
  );
  if (header) {
    const cs = window.getComputedStyle(header);
    if (cs.position === 'static') {
      header.style.setProperty('position', 'relative', 'important');
    }
    header.style.setProperty('z-index', '900', 'important');
  }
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

// =========================================
// LOAD FILTERS
// =========================================
async function loadFilters() {
  try {
    const props = await apiFetch('/api/properties');
    allProperties = props.data || [];

    const allowedPropIds = allProperties.map(p => String(p.id));

    const selectProp = document.getElementById('filterProperty');
    allProperties.forEach(function (p) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      selectProp.appendChild(opt);
    });

    createPropertyDropdown();
    enhanceUnitSelect();
    createUnitDropdown();

    const units = await apiFetch('/api/units');

    allUnits = (units.data || []).filter(function(u) {
      return allowedPropIds.includes(String(u.propertyId));
    });

    updateUnitOptions(false);

    selectProp.addEventListener('change', function() {
      currentPage = 1;
      updatePropertyTriggerLabel();
      closePropertyDropdown();
      updateUnitOptions(false);
      renderList();
    });

    const unitSelect = document.getElementById('filterUnit');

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
// DROPDOWN PROPERTY (GLASS)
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

  updatePropertyTriggerLabel();

  const dropdown = document.createElement('div');
  dropdown.id = 'propertyPickerDropdown';

  dropdown.style.cssText = `
    display: none;
    position: fixed;
    max-height: 300px;
    overflow: hidden;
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

  dropdown.appendChild(pinned);
  dropdown.appendChild(list);
  document.body.appendChild(dropdown);

  trigger.addEventListener('click', function(event) {
    event.preventDefault();
    event.stopPropagation();

    closeUnitDropdown();

    const isOpen = dropdown.style.display === 'flex';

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

// =========================================
// POSISI TOP KALENDER UNTUK DISELARASKAN
// =========================================
function getUpcomingCalendarTop(instance) {
  if (!instance || !instance.calendarContainer) return null;

  const cal = instance.calendarContainer;
  const input = instance.altInput || instance.input;

  if (!input) return null;

  const rect = input.getBoundingClientRect();
  const calendarHeight = cal.offsetHeight || 320;

  let top = rect.bottom + 19;

  if (top + calendarHeight > window.innerHeight - 10) {
    top = rect.top - calendarHeight - 8;
  }

  return Math.max(10, top);
}

function openPropertyDropdown() {
  const dropdown = document.getElementById('propertyPickerDropdown');
  const trigger = document.getElementById('filterPropertyTrigger');
  const select = document.getElementById('filterProperty');
  const list = document.getElementById('propertyPickerList');
  const pinned = document.getElementById('propertyPickerPinned');

  if (!dropdown || !trigger || !select || !list || !pinned) return;

  let mobileCalendarTop = null;
  if (window.innerWidth <= 768 && datePicker) {
    mobileCalendarTop = getUpcomingCalendarTop(datePicker);
  }

  if (datePicker && datePicker.isOpen) datePicker.close();

  pinned.innerHTML = '';
  list.innerHTML = '';

  const rect = trigger.getBoundingClientRect();
  const dropdownWidth = rect.width;

  let left = rect.left;
  let top = rect.bottom + POPUP_GAP;

  if (mobileCalendarTop !== null) {
    top = mobileCalendarTop;
  }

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
        }, 100);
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

  if (
    window.innerWidth > 768 &&
    top + actualHeight > window.innerHeight - 10
  ) {
    top = rect.top - actualHeight - POPUP_GAP;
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
    flex-direction: column;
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
    flex-shrink: 0;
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
  label.textContent = select.options[select.selectedIndex]?.text || 'Semua Unit';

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
    if (dropdown && dropdown.style.display === 'flex') {
      closeUnitDropdown();
      return;
    }

    closePropertyDropdown();
    openUnitDropdown(currentUnitOptions);
  });
}

function openUnitDropdown(units) {
  createUnitDropdown();

  let mobileCalendarTop = null;
  if (window.innerWidth <= 768 && datePicker) {
    mobileCalendarTop = getUpcomingCalendarTop(datePicker);
  }

  if (datePicker && datePicker.isOpen) datePicker.close();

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
  let top = rect.bottom + POPUP_GAP;

  if (mobileCalendarTop !== null) {
    top = mobileCalendarTop;
  }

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

  units.forEach(function (u) {
    addOptionTo(list, 'Unit ' + u.name, String(u.id));
  });

  dropdown.style.display = 'flex';

  const actualHeight = dropdown.getBoundingClientRect().height;

  if (
    window.innerWidth > 768 &&
    top + actualHeight > window.innerHeight - 10
  ) {
    top = rect.top - actualHeight - POPUP_GAP;
    if (top < 10) top = 10;
    dropdown.style.top = top + 'px';
  }
}

window.updateUnitOptions = function(showDropdown = true) {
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
  currentUnitOptions = filtered;
  updateUnitTriggerLabel();

  if (showDropdown && propId) {
    openUnitDropdown(filtered);
  } else {
    closeUnitDropdown();
  }
};

// =========================================
// BOOKINGS
// =========================================
async function loadBookings() {
  try {
    const res = await apiFetch('/api/bookings');
    allBookings = res.data || [];
    renderList();
    revealUpcomingPage();
  } catch (err) {
    console.error(err);
    revealUpcomingPage();
  }
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).replace(/\//g, '-');
}

function hitungMalam(checkIn, checkOut) {
  const ci = new Date(checkIn);
  const co = new Date(checkOut);
  const diff = Math.round((co - ci) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}

// =========================================
// RENDER LIST
// =========================================
function renderList() {
  const filterProp = document.getElementById('filterProperty').value;
  const filterUnit = document.getElementById('filterUnit').value;
  const container = document.getElementById('upcomingList');
  const summaryBadge = document.getElementById('summaryBadge');

  let startFilter = '';
  if (datePicker && datePicker.selectedDates.length > 0) {
    startFilter = datePicker.formatDate(
      datePicker.selectedDates[0],
      "Y-m-d"
    );
  }

  const list = allBookings.filter(function (b) {
    if (b.status === 'cancelled') return false;

    const bStart = getLocalDateStr(b.checkIn);
    const inDateRange = (!startFilter || bStart >= startFilter);

    const unitObj = b.unit || allUnits.find(function(u) {
      return String(u.id) === String(b.unitId);
    });

    const matchProp = !filterProp ||
      (unitObj && String(unitObj.propertyId) === filterProp);
    const matchUnit = !filterUnit ||
      String(b.unitId) === filterUnit;

    return inDateRange && matchProp && matchUnit;
  });

  list.sort((a, b) => new Date(a.checkIn) - new Date(b.checkIn));

  summaryBadge.innerHTML =
    '<span style="display:inline-block;width:8px;height:8px;border-radius:9999px;background:#34D399;box-shadow:0 0 10px rgba(52,211,153,0.75);"></span>' +
    '<span>Total: ' + list.length + ' tamu</span>';

  const totalPages = Math.ceil(list.length / itemsPerPage);

  if (currentPage > totalPages && totalPages > 0) {
    currentPage = totalPages;
  }

  if (currentPage < 1) currentPage = 1;

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedList = list.slice(startIndex, endIndex);

  if (list.length === 0) {
    container.innerHTML =
      '<div class="col-span-full text-center py-10 text-slate-400 font-semibold" style="background:linear-gradient(160deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%); border:1px solid rgba(255,255,255,0.10); border-radius:20px;">Tidak ada tamu untuk periode ini.</div>';

    renderPagination(1);
    return;
  }

  container.innerHTML = paginatedList.map(function (b) {
    const color = OTA_COLORS[b.source] || OTA_COLORS.manual;
    const uiColor = color.ui || color.bg;
    const unitName = (b.unit && b.unit.name) || '-';
    const guest = b.guestName || 'Tamu ' + color.label;
    const nights = hitungMalam(b.checkIn, b.checkOut);
    const ci = formatDate(b.checkIn);
    const co = formatDate(b.checkOut);

    const currentTime = new Date();
    const createdAt = new Date(b.createdAt);
    const diffHours = (currentTime - createdAt) / (1000 * 60 * 60);
    const isNewBooking = diffHours <= 24;

    return '<div class="upcoming-card p-3 flex flex-col overflow-hidden" style="background:linear-gradient(160deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.035) 50%, rgba(255,255,255,0.07) 100%); border:1px solid rgba(255,255,255,0.14); border-radius:24px; box-shadow: inset 0 1px 0 rgba(255,255,255,0.24), inset 1px 0 0 rgba(255,255,255,0.10), inset -1px 0 0 rgba(255,255,255,0.08), inset 0 -1px 0 rgba(0,0,0,0.55), 0 20px 50px rgba(0,0,0,0.60), 0 8px 20px rgba(0,0,0,0.45); backdrop-filter: blur(44px) saturate(190%); -webkit-backdrop-filter: blur(44px) saturate(190%); box-sizing:border-box; height:198px; min-height:198px; max-height:198px; justify-content:flex-start;">' +

      '<div class="flex items-center justify-between" style="margin-bottom:8px; gap:6px;">' +
        '<div class="flex items-center gap-2 min-w-0">' +
          '<div class="w-6 h-6 rounded-full flex items-center justify-center text-white font-bold text-[9px] shrink-0" style="background:' + uiColor + '">' + color.label.substring(0,2) + '</div>' +
          '<span class="font-extrabold text-sm tracking-wide truncate" style="color: ' + uiColor + ' !important;">' + color.label + '</span>' +
        '</div>' +
        '<div class="font-bold text-[10px] px-2 py-1 rounded truncate max-w-[110px]" style="background:rgba(255,255,255,0.10); border:1px solid rgba(255,255,255,0.14); color:#F8FAFC;">' + unitName + '</div>' +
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
          '<span class="font-bold text-xs uppercase" style="color: ' + (isNewBooking ? '#34D399' : '#60A5FA') + ' !important; line-height:1.2; display:inline-block;">' +
            (isNewBooking ? 'NEW BOOKING' : 'UPCOMING') +
          '</span>' +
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
  const listContainer = document.getElementById('upcomingList');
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
// DATE PICKER
// =========================================
function applyDateInputFontSize() {
  if (!datePicker) return;

  const size = window.innerWidth <= 768 ? '10px' : '';
  const targets = [
    datePicker.altInput,
    datePicker.input,
    document.getElementById('datePicker')
  ];

  targets.forEach(function(el) {
    if (!el) return;
    if (size) {
      el.style.setProperty('font-size', size, 'important');
    } else {
      el.style.removeProperty('font-size');
    }
  });
}

function resetFlatpickrInputStyle() {
  if (!datePicker) return;

  const els = [
    datePicker.altInput,
    datePicker.input,
    document.getElementById('datePicker')
  ];

  els.forEach(function(el) {
    if (!el) return;
    el.style.setProperty('background', 'transparent', 'important');
    el.style.setProperty('background-color', 'transparent', 'important');
    el.style.setProperty('background-image', 'none', 'important');
    el.style.setProperty('border', 'none', 'important');
    el.style.setProperty('box-shadow', 'none', 'important');
    el.style.setProperty('backdrop-filter', 'none', 'important');
    el.style.setProperty('-webkit-backdrop-filter', 'none', 'important');
    el.style.setProperty('outline', 'none', 'important');
    el.style.setProperty('color', '#F8FAFC', 'important');
    el.style.setProperty('-webkit-text-fill-color', '#F8FAFC', 'important');
    el.style.setProperty('padding', '0', 'important');
    el.style.setProperty('height', 'auto', 'important');
    el.style.setProperty('border-radius', '0', 'important');
  });

  applyDateInputFontSize();
}

// Cari tepi kiri wrapper pill tanggal (yang berisi label "TGL:" + input)
function getDatePillLeft(input) {
  if (!input) return 0;

  const inputRect = input.getBoundingClientRect();
  let el = input.parentElement;
  let guard = 0;

  while (el && el !== document.body && guard < 4) {
    const r = el.getBoundingClientRect();

    if (
      r.width > inputRect.width + 8 &&
      r.left < inputRect.left - 1 &&
      r.width < 420
    ) {
      return r.left;
    }

    el = el.parentElement;
    guard++;
  }

  return inputRect.left;
}

function getDateAnchorElement() {
  const input =
    (datePicker && datePicker.altInput) ||
    document.getElementById('datePicker');
  if (!input) return null;

  let el = input;
  let rect = el.getBoundingClientRect();
  let guard = 0;

  while (el.parentElement && guard < 4 && rect.height < 38) {
    el = el.parentElement;
    rect = el.getBoundingClientRect();
    guard++;
  }
  return el;
}

// Posisi kalender Upcoming: HP (lama) + PC (sejajar popup + sejajar pill tanggal)
function positionUpcomingCalendar(instance) {
  if (!instance || !instance.calendarContainer) return;

  const cal = instance.calendarContainer;
  const input = instance.altInput || instance.input;

  if (!input) return;

  if (cal.parentNode !== document.body) {
    document.body.appendChild(cal);
  }

  const isMobile = window.innerWidth <= 768;

  if (isMobile) {
    cal.classList.add('fp-upcoming-mobile');

    const rect = input.getBoundingClientRect();
    const calendarWidth = Math.min(320, window.innerWidth * 0.9);

    let left = rect.left;
    left = Math.max(45, Math.min(
      left,
      window.innerWidth - calendarWidth - 10
    ));

    const top = getUpcomingCalendarTop(instance);

    cal.style.setProperty('position', 'fixed', 'important');
    cal.style.setProperty('left', left + 'px', 'important');
    cal.style.setProperty('top', top + 'px', 'important');
    cal.style.setProperty('right', 'auto', 'important');
    cal.style.setProperty('bottom', 'auto', 'important');
    cal.style.setProperty('width', calendarWidth + 'px', 'important');
    cal.style.setProperty('max-width', '90vw', 'important');
    cal.style.setProperty('transform', 'translateX(-39px)', 'important');
    cal.style.setProperty('margin', '0', 'important');
    cal.style.setProperty('z-index', '9999999', 'important');
    return;
  }

  // ===== PC: sejajarkan TOP & LEFT dengan popup Property/Unit =====
  cal.classList.remove('fp-upcoming-mobile');

  const calRect = cal.getBoundingClientRect();
  const calWidth = calRect.width || 320;
  const calHeight = calRect.height || 320;

  const rowAnchor =
    document.getElementById('filterUnitTrigger') ||
    document.getElementById('filterPropertyTrigger') ||
    input;
  const rowRect = rowAnchor.getBoundingClientRect();

  // LEFT: ikut tepi kiri pill tanggal supaya sejajar dengan pill & popup
  let left = getDatePillLeft(input);

  if (left + calWidth > window.innerWidth - 10) {
    left = window.innerWidth - calWidth - 10;
  }
  left = Math.max(10, left);

  let top = rowRect.bottom + POPUP_GAP;
  if (top + calHeight > window.innerHeight - 10) {
    top = rowRect.top - calHeight - POPUP_GAP;
  }
  top = Math.max(10, top);

  cal.style.setProperty('position', 'fixed', 'important');
  cal.style.setProperty('left', left + 'px', 'important');
  cal.style.setProperty('top', top + 'px', 'important');
  cal.style.setProperty('right', 'auto', 'important');
  cal.style.setProperty('bottom', 'auto', 'important');
  cal.style.setProperty('width', calWidth + 'px', 'important');
  cal.style.setProperty('max-width', 'none', 'important');
  cal.style.setProperty('transform', 'none', 'important');
  cal.style.setProperty('margin', '0', 'important');
  cal.style.setProperty('z-index', '9999999', 'important');
}

function initDatePicker() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = getLocalDateStr(tomorrow);
  const inputTgl = document.getElementById('datePicker');

  if (typeof flatpickr !== 'undefined' && inputTgl) {
    datePicker = flatpickr("#datePicker", {
      mode: "single",
      disableMobile: true,
      monthSelectorType: "static",
      dateFormat: "Y-m-d",
      altInput: true,
      altFormat: "d/m/Y",
      locale: "id",
      minDate: tomorrowStr,
      defaultDate: tomorrowStr,
      position: "below",
      static: false,
      appendTo: document.body,

      onOpen: function(selectedDates, dateStr, instance) {
        closePropertyDropdown();
        closeUnitDropdown();

        applyDateInputFontSize();
        fixDatePillStacking();

        positionUpcomingCalendar(instance);

        requestAnimationFrame(function() {
          if (instance.isOpen) {
            positionUpcomingCalendar(instance);
            requestAnimationFrame(function() {
              if (instance.isOpen) positionUpcomingCalendar(instance);
            });
          }
        });
      },

      onChange: function() {
        currentPage = 1;
        renderList();
      },

      onClose: function(selectedDates, dateStr, instance) {
        if (instance && instance.calendarContainer) {
          instance.calendarContainer.classList.remove('fp-upcoming-mobile');
        }
      }
    });

    resetFlatpickrInputStyle();
    fixDatePillStacking();

    if (datePicker.altInput) {
      datePicker.altInput.setAttribute('readonly', 'readonly');
      datePicker.altInput.setAttribute('inputmode', 'none');
      datePicker.altInput.style.cursor = 'pointer';
    }

    let repositionRaf = null;
    function scheduleReposition() {
      if (!datePicker || !datePicker.isOpen) return;
      if (repositionRaf) cancelAnimationFrame(repositionRaf);
      repositionRaf = requestAnimationFrame(function() {
        repositionRaf = null;
        if (datePicker && datePicker.isOpen) {
          positionUpcomingCalendar(datePicker);
        }
      });
    }

    window.addEventListener('resize', function() {
      applyDateInputFontSize();
      fixDatePillStacking();
    });
    window.addEventListener('resize', scheduleReposition);
    window.addEventListener('scroll', scheduleReposition, { passive: true });
  }
}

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
initDatePicker();

// Buka kunci halaman begitu UI custom + datepicker siap
revealUpcomingPage();
setTimeout(revealUpcomingPage, 1000);

init();