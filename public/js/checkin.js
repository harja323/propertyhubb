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

// State visual kalender: true = belum memilih tanggal (highlight disembunyikan)
let isDefaultRange = true;
let suppressRangeVisualChange = false;

const now = new Date();
const year = now.getFullYear();

function getLocalDateStr(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const todayStr = getLocalDateStr(new Date());

document.getElementById('monthTitle').textContent = 'Jadwal Tahun ' + year;

// --- VARIABEL PAGINATION ---
let currentPage = 1;
let itemsPerPage = 12;

// --- KONSTANTA POPUP (SAMA DENGAN AVAILABILITY) ---
const POPUP_GAP = 6;
const LIST_MAX_ITEMS = 4;
const ITEM_MIN_HEIGHT = 44;
const ITEM_GAP = 4;
const LIST_MAX_HEIGHT = (LIST_MAX_ITEMS * ITEM_MIN_HEIGHT) + ((LIST_MAX_ITEMS - 1) * ITEM_GAP); // 188px
const ESTIMATED_POPUP_MAX_HEIGHT = LIST_MAX_HEIGHT + 76;

function updateItemsPerPage() {
  itemsPerPage = window.innerWidth <= 768 ? 5 : 12;
}
updateItemsPerPage();

window.addEventListener('resize', function () {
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
function revealCheckinPage() {
  if (window.__checkinRevealed) return;
  window.__checkinRevealed = true;

  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      document.documentElement.classList.remove('ph-page-loading');
    });
  });
}

// =========================================
// INJEKSI CSS
// =========================================
if (!document.getElementById('pagination-css-fix')) {
  const style = document.createElement('style');
  style.id = 'pagination-css-fix';

  style.innerHTML = `
    ::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
    * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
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
       FIX KOLOM TANGGAL TIDAK MENIMPA HEADER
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

    #dateFilterWrapper,
    #dateFilterWrapper .flatpickr-wrapper,
    #dateRangePicker,
    #dateRangePicker.flatpickr-input,
    .flatpickr-input,
    input.flatpickr-input,
    input.flatpickr-input.form-control,
    input.flatpickr-input.input {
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

    #bookingList { align-items: start !important; }

    #bookingList > .booking-card {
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
      font-size: 10px !important;
      font-weight: 700 !important;
      white-space: nowrap !important;
    }

    #dateRangePicker::placeholder,
    .flatpickr-input::placeholder {
      color: rgba(248,250,252,0.45) !important;
    }

    /* ============================================
       FLATPICKR — NAVY EKSPLISIT
       ============================================ */
    .flatpickr-calendar {
      background: linear-gradient(165deg, rgba(33, 41, 66, 0.97) 0%, rgba(23, 29, 48, 0.98) 100%) !important;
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
      white-space: nowrap !important;
      text-overflow: clip !important;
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

    /* STATE DEFAULT: SEMBUNYIKAN HIGHLIGHT RANGE */
    .flatpickr-calendar.fp-default-range .flatpickr-day.selected,
    .flatpickr-calendar.fp-default-range .flatpickr-day.startRange,
    .flatpickr-calendar.fp-default-range .flatpickr-day.endRange,
    .flatpickr-calendar.fp-default-range .flatpickr-day.inRange {
      background: transparent !important;
      background-color: transparent !important;
      border-color: transparent !important;
      color: #E2E8F0 !important;
      box-shadow: none !important;
    }

    .flatpickr-calendar.fp-default-range .flatpickr-day.selected:hover,
    .flatpickr-calendar.fp-default-range .flatpickr-day.startRange:hover,
    .flatpickr-calendar.fp-default-range .flatpickr-day.endRange:hover,
    .flatpickr-calendar.fp-default-range .flatpickr-day.inRange:hover {
      background: rgba(255,255,255,0.10) !important;
      border-color: rgba(255,255,255,0.14) !important;
      color: #E2E8F0 !important;
      box-shadow: none !important;
    }

    .flatpickr-calendar.fp-default-range .flatpickr-day.today {
      border-color: rgba(255,255,255,0.30) !important;
    }

    .flatpickr-calendar.fp-default-range .flatpickr-day.today:hover {
      background: rgba(255,255,255,0.10) !important;
      border-color: rgba(255,255,255,0.30) !important;
    }

    /* POPUP PROPERTY & UNIT */
    #propertyPickerDropdown,
    #unitPickerDropdown {
      height: auto !important;
      min-height: 0 !important;
      max-height: none !important;
      display: none;
      flex-direction: column !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
    }

    #propertyPickerPinned,
    #unitPickerPinned {
      flex-shrink: 0 !important;
    }

    #propertyPickerList,
    #unitPickerList {
      flex: 0 1 auto !important;
      min-height: 0 !important;
      max-height: ${LIST_MAX_HEIGHT}px !important;
      overflow-y: auto !important;
      overscroll-behavior: contain !important;
      scrollbar-width: none !important;
      -ms-overflow-style: none !important;
    }

    #propertyPickerList::-webkit-scrollbar,
    #unitPickerList::-webkit-scrollbar {
      display: none !important;
      width: 0 !important;
      height: 0 !important;
    }

    /* MOBILE */
    @media (max-width: 768px) {
      main {
        padding-bottom: 70px !important;
      }

      #paginationContainer {
        right: 20px !important;
        bottom: 15px !important;
        z-index: 40 !important;
      }

      #bookingList > .booking-card {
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

      #dateRangePicker,
      #dateRangePicker.flatpickr-input,
      .flatpickr-input,
      input.flatpickr-input,
      input.flatpickr-input.form-control,
      input.flatpickr-input.input {
        font-size: 10px !important;
      }

      .flatpickr-calendar {
        left: 50% !important;
        transform: translateX(-50%) !important;
        margin-top: 18px !important;
        width: 90vw !important;
        max-width: 320px !important;
      }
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
    document.getElementById('dateRangePicker')
  ];

  inputs.forEach(function (el) {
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

  const wrapper = document.getElementById('dateFilterWrapper');
  if (wrapper) {
    wrapper.style.setProperty('position', 'static', 'important');
    wrapper.style.setProperty('z-index', 'auto', 'important');
  }

  const anchor = getDateAnchorElement();
  if (anchor && anchor !== wrapper) {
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
// POSISI POPUP
// =========================================
function getPopupTop(trigger) {
  const rect = trigger.getBoundingClientRect();
  let top = rect.bottom + POPUP_GAP;

  if (top + ESTIMATED_POPUP_MAX_HEIGHT > window.innerHeight - 10) {
    top = rect.top - ESTIMATED_POPUP_MAX_HEIGHT - POPUP_GAP;
  }

  return Math.max(10, top);
}

function getDateAnchorElement() {
  const input =
    (datePicker && datePicker.altInput) ||
    document.getElementById('dateRangePicker');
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

function alignCalendarToPopups(instance) {
  if (window.innerWidth <= 768) return;

  const calendar = instance.calendarContainer;
  const input = instance.altInput || instance.input;
  if (!calendar || !input) return;

  const rowTrigger =
    document.getElementById('filterUnitTrigger') ||
    document.getElementById('filterPropertyTrigger') ||
    getDateAnchorElement();
  const dateAnchor = getDateAnchorElement();

  if (!rowTrigger || !dateAnchor) return;

  const rowRect = rowTrigger.getBoundingClientRect();
  const dateRect = dateAnchor.getBoundingClientRect();
  const calRect = calendar.getBoundingClientRect();
  const calWidth = calRect.width || 320;
  const calHeight = calRect.height || 340;

  const baseBottom = Math.min(rowRect.bottom, dateRect.bottom);

  let leftViewport = getDatePillLeft(input);
  if (leftViewport + calWidth > window.innerWidth - 10) {
    leftViewport = window.innerWidth - calWidth - 10;
  }
  leftViewport = Math.max(10, leftViewport);

  let topViewport = baseBottom + POPUP_GAP;
  if (topViewport + calHeight > window.innerHeight - 10) {
    topViewport = rowRect.top - calHeight - POPUP_GAP;
  }
  topViewport = Math.max(10, topViewport);

  const leftDoc = leftViewport + window.scrollX;
  const topDoc = topViewport + window.scrollY;

  calendar.style.left = leftDoc + 'px';
  calendar.style.top = topDoc + 'px';
}

// =========================================
// PROPERTY DROPDOWN
// =========================================
function createPropertyDropdown() {
  if (document.getElementById('propertyPickerDropdown')) return;

  const dropdown = document.createElement('div');
  dropdown.id = 'propertyPickerDropdown';

  dropdown.style.cssText = `
    display: none;
    position: fixed;
    background: linear-gradient(165deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.06) 100%);
    border: 1px solid rgba(255,255,255,0.16);
    border-radius: 16px;
    padding: 8px;
    z-index: 100000;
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
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    gap: 4px;
    background: transparent;
    scrollbar-width: none;
    -ms-overflow-style: none;
  `;

  list.addEventListener('wheel', function (e) {
    e.stopPropagation();
  }, { passive: true });

  dropdown.appendChild(pinned);
  dropdown.appendChild(list);
  document.body.appendChild(dropdown);

  document.addEventListener('click', function (event) {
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

function closePropertyDropdown() {
  const dropdown = document.getElementById('propertyPickerDropdown');
  if (dropdown) dropdown.style.display = 'none';
}

function updatePropertyTriggerLabel() {
  const select = document.getElementById('filterProperty');
  const label = document.getElementById('filterPropertyLabel');
  if (!select || !label) return;

  const selected = select.options[select.selectedIndex];
  label.textContent = selected ? selected.textContent : 'Semua Properti';
}

function openPropertyDropdown() {
  createPropertyDropdown();
  closeUnitDropdown();

  if (datePicker && datePicker.isOpen) datePicker.close();

  const dropdown = document.getElementById('propertyPickerDropdown');
  const list = document.getElementById('propertyPickerList');
  const pinned = document.getElementById('propertyPickerPinned');
  const select = document.getElementById('filterProperty');
  const trigger = document.getElementById('filterPropertyTrigger');

  if (!dropdown || !list || !pinned || !select || !trigger) return;

  const rect = trigger.getBoundingClientRect();
  const dropdownWidth = rect.width;

  let left = rect.left;
  let top = getPopupTop(trigger);

  if (left + dropdownWidth > window.innerWidth - 10) {
    left = window.innerWidth - dropdownWidth - 10;
  }
  left = Math.max(10, left);

  pinned.innerHTML = '';
  list.innerHTML = '';

  function addOptionTo(container, label, value) {
    const isSelected = select.value === value;

    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = (isSelected ? '▸ ' : '') + label;
    button.setAttribute('aria-selected', String(isSelected));

    button.style.cssText = `
      display: block;
      width: 100%;
      min-height: ${ITEM_MIN_HEIGHT}px;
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

    button.addEventListener('mouseenter', function () {
      button.style.backgroundColor = 'rgba(255,255,255,0.12)';
      button.style.borderColor = 'rgba(255,255,255,0.14)';
    });

    button.addEventListener('mouseleave', function () {
      const selNow = select.value === value;
      button.style.backgroundColor = selNow ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.04)';
      button.style.borderColor = selNow ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.04)';
    });

    button.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();

      select.value = value;
      updatePropertyTriggerLabel();
      closePropertyDropdown();

      select.dispatchEvent(new Event('change', { bubbles: true }));

      if (value !== '') {
        setTimeout(function () {
          openUnitDropdown(currentUnitOptions);
        }, 0);
      }
    });

    container.appendChild(button);
  }

  addOptionTo(pinned, 'Semua Property', '');

  allProperties.forEach(function (p) {
    addOptionTo(list, p.name, String(p.id));
  });

  dropdown.style.width = dropdownWidth + 'px';
  dropdown.style.left = left + 'px';
  dropdown.style.top = Math.max(10, top) + 'px';
  dropdown.style.display = 'flex';
}

// =========================================
// PROPERTY TRIGGER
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

  trigger.addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();

    if (datePicker && datePicker.isOpen) datePicker.close();

    const dropdown = document.getElementById('propertyPickerDropdown');

    if (dropdown && dropdown.style.display === 'flex') {
      closePropertyDropdown();
      return;
    }

    closeUnitDropdown();
    openPropertyDropdown();
  });
}

// =========================================
// UNIT DROPDOWN
// =========================================
function createUnitDropdown() {
  if (document.getElementById('unitPickerDropdown')) return;

  const dropdown = document.createElement('div');
  dropdown.id = 'unitPickerDropdown';

  dropdown.style.cssText = `
    display: none;
    position: fixed;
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
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    gap: 4px;
    background: transparent;
    scrollbar-width: none;
    -ms-overflow-style: none;
  `;

  list.addEventListener('wheel', function (e) {
    e.stopPropagation();
  }, { passive: true });

  dropdown.appendChild(pinned);
  dropdown.appendChild(list);
  document.body.appendChild(dropdown);

  document.addEventListener('click', function (event) {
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
  const label = document.getElementById('filterUnitLabel');
  if (!select || !label) return;

  const selected = select.options[select.selectedIndex];
  label.textContent = selected ? selected.textContent : 'Semua Unit';
}

function openUnitDropdown(units) {
  createUnitDropdown();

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
  let top = getPopupTop(anchor);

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
      min-height: ${ITEM_MIN_HEIGHT}px;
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

    button.addEventListener('mouseenter', function () {
      button.style.backgroundColor = 'rgba(255,255,255,0.12)';
      button.style.borderColor = 'rgba(255,255,255,0.14)';
    });

    button.addEventListener('mouseleave', function () {
      const selNow = unitSelect.value === value;
      button.style.backgroundColor = selNow ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.04)';
      button.style.borderColor = selNow ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.04)';
    });

    button.addEventListener('click', function (e) {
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

  units.forEach(function (u) {
    addOptionTo(list, 'Unit ' + u.name, String(u.id));
  });

  dropdown.style.width = dropdownWidth + 'px';
  dropdown.style.left = left + 'px';
  dropdown.style.top = Math.max(10, top) + 'px';
  dropdown.style.display = 'flex';
}

// =========================================
// UNIT TRIGGER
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

  trigger.addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();

    if (datePicker && datePicker.isOpen) datePicker.close();

    const dropdown = document.getElementById('unitPickerDropdown');

    if (dropdown && dropdown.style.display === 'flex') {
      closeUnitDropdown();
      return;
    }

    closePropertyDropdown();
    openUnitDropdown(currentUnitOptions);
  });
}

// =========================================
// UPDATE UNIT OPTIONS
// =========================================
function updateUnitOptions(showDropdown = false) {
  const propId = document.getElementById('filterProperty').value;
  const unitSelect = document.getElementById('filterUnit');

  unitSelect.innerHTML = '<option value="">Semua Unit</option>';

  const filtered = propId
    ? allUnits.filter(function (u) {
        return String(u.propertyId) === propId;
      })
    : allUnits;

  currentUnitOptions = filtered;

  filtered.forEach(function (u) {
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
}

window.updateUnitFilter = function (showDropdown = false) {
  updateUnitOptions(showDropdown);
  currentPage = 1;
  renderList();
};

window.filterBookings = function () {
  currentPage = 1;
  renderList();
};

// =========================================
// LOAD FILTER PROPERTY DAN UNIT
// =========================================
async function loadFilters() {
  try {
    const props = await apiFetch('/api/properties');
    allProperties = props.data || [];

    const allowedPropIds = allProperties.map(function (p) {
      return String(p.id);
    });

    const propSelect = document.getElementById('filterProperty');

    propSelect.innerHTML = '<option value="">Semua Properti</option>';

    allProperties.forEach(function (p) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      propSelect.appendChild(opt);
    });

    const units = await apiFetch('/api/units');

    allUnits = (units.data || []).filter(function (u) {
      return allowedPropIds.includes(String(u.propertyId));
    });

    currentUnitOptions = allUnits;

    createPropertyDropdown();
    createUnitDropdown();
    enhancePropertySelect();
    enhanceUnitSelect();

    propSelect.addEventListener('change', function () {
      currentPage = 1;
      updatePropertyTriggerLabel();
      closePropertyDropdown();
      updateUnitOptions(false);
      renderList();
    });

    const unitSelect = document.getElementById('filterUnit');

    unitSelect.addEventListener('change', function () {
      currentPage = 1;
      updateUnitTriggerLabel();
      renderList();
    });

    updatePropertyTriggerLabel();
    updateUnitTriggerLabel();

  } catch (err) {
    console.error('Gagal load filter:', err);
  }
}

// =========================================
// LOAD BOOKINGS
// =========================================
async function loadBookings() {
  try {
    const res = await apiFetch('/api/bookings');
    allBookings = res.data || [];
    renderList();
    revealCheckinPage();
  } catch (err) {
    console.error(err);
    revealCheckinPage();
  }
}

// =========================================
// FORMAT TANGGAL DAN MALAM
// =========================================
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
// RENDER BOOKING LIST
// =========================================
function renderList() {
  const filterProp = document.getElementById('filterProperty').value;
  const filterUnit = document.getElementById('filterUnit').value;

  let startFilter = year + '-01-01';
  let endFilter = year + '-12-31';

  if (datePicker && datePicker.selectedDates.length > 0) {
    startFilter = datePicker.formatDate(datePicker.selectedDates[0], 'Y-m-d');

    if (datePicker.selectedDates.length > 1) {
      endFilter = datePicker.formatDate(datePicker.selectedDates[1], 'Y-m-d');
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

    const unitObj = b.unit || allUnits.find(function (u) {
      return String(u.id) === String(b.unitId);
    });

    const matchProp = !filterProp ||
      (unitObj && String(unitObj.propertyId) === filterProp);

    const matchUnit = !filterUnit ||
      String(b.unitId) === filterUnit;

    return (
      b.status !== 'cancelled' &&
      inDateRange &&
      matchProp &&
      matchUnit
    );
  });

  list.sort(function (a, b) {
    return new Date(a.checkIn) - new Date(b.checkIn);
  });

  if (summaryBadge) {
    summaryBadge.innerHTML =
      '<span style="display:inline-block;width:8px;height:8px;border-radius:9999px;background:#34D399;box-shadow:0 0 10px rgba(52,211,153,0.75);"></span>' +
      '<span>Total: ' + list.length + ' booking</span>';
  }

  if (list.length === 0) {
    currentPage = 1;

    container.innerHTML =
      '<div class="col-span-full text-center py-10 text-slate-400 font-semibold" style="background:linear-gradient(160deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%); border:1px solid rgba(255,255,255,0.10); border-radius:20px;">Tidak ada booking yang sesuai filter.</div>';

    renderPagination(1);
    return;
  }

  const totalPages = Math.ceil(list.length / itemsPerPage);

  if (currentPage > totalPages) currentPage = totalPages;
  if (currentPage < 1) currentPage = 1;

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;

  const paginatedList = list.slice(startIndex, endIndex);

  container.innerHTML = paginatedList.map(function (b) {
    const color = OTA_COLORS[b.source] || OTA_COLORS.manual;
    const uiColor = color.ui || color.bg;
    const unitName = (b.unit && b.unit.name) || '-';

    const nights = hitungMalam(b.checkIn, b.checkOut);
    const ci = formatDate(b.checkIn);
    const co = formatDate(b.checkOut);

    const ciStr = getLocalDateStr(b.checkIn);

    let statusText = 'BOOKED';

    if (b.status === 'checked_in') {
      statusText = 'CHECK-IN';
    } else if (b.status === 'checked_out') {
      statusText = 'CHECK-OUT';
    } else if (ciStr > todayStr) {
      statusText = 'NEW';
    }

    return '<div class="booking-card p-3 flex flex-col overflow-hidden" style="background:linear-gradient(160deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.035) 50%, rgba(255,255,255,0.07) 100%); border:1px solid rgba(255,255,255,0.14); border-radius:24px; box-shadow: inset 0 1px 0 rgba(255,255,255,0.24), inset 1px 0 0 rgba(255,255,255,0.10), inset -1px 0 0 rgba(255,255,255,0.08), inset 0 -1px 0 rgba(0,0,0,0.55), 0 20px 50px rgba(0,0,0,0.60), 0 8px 20px rgba(0,0,0,0.45); backdrop-filter: blur(44px) saturate(190%); -webkit-backdrop-filter: blur(44px) saturate(190%); box-sizing:border-box; height:198px; min-height:198px; max-height:198px; justify-content:flex-start;">' +

      '<div class="flex items-center justify-between" style="margin-bottom:8px; gap:6px;">' +
        '<div class="flex items-center gap-2 min-w-0">' +
          '<div class="w-6 h-6 rounded-full flex items-center justify-center text-white font-bold text-[9px] shrink-0" style="background:' + uiColor + '">' +
            color.label.substring(0, 2) +
          '</div>' +
          '<span class="font-extrabold text-sm tracking-wide truncate" style="color: ' + uiColor + ' !important;">' +
            color.label +
          '</span>' +
        '</div>' +
        '<div class="font-bold text-[10px] px-2 py-1 rounded truncate max-w-[120px]" style="background:rgba(255,255,255,0.10); border:1px solid rgba(255,255,255,0.14); color:#F8FAFC;">' +
          unitName +
        '</div>' +
      '</div>' +

      '<div class="flex flex-col gap-1">' +
        '<div class="flex justify-between items-center text-xs text-slate-300 gap-2">' +
          '<span class="shrink-0">Guest</span>' +
          '<span class="font-bold text-white truncate max-w-[140px]">' +
            (b.guestName ? b.guestName : '-') +
          '</span>' +
        '</div>' +

        '<div class="flex justify-between text-xs text-slate-300">' +
          '<span>Night</span>' +
          '<span class="font-bold text-white">' + nights + '</span>' +
        '</div>' +

        '<div class="flex justify-between text-xs">' +
          '<span style="color:#34D399 !important; font-weight:bold;">Check In</span>' +
          '<span style="color:#34D399 !important; font-weight:bold;">' + ci + '</span>' +
        '</div>' +

        '<div class="flex justify-between text-xs">' +
          '<span style="color:#FB7185 !important; font-weight:bold;">Check Out</span>' +
          '<span style="color:#FB7185 !important; font-weight:bold;">' + co + '</span>' +
        '</div>' +
      '</div>' +

      '<div style="margin-top:auto; border-top:1px solid rgba(255,255,255,0.10); padding-top:6px;">' +
        '<div class="text-slate-400 text-[10px] font-semibold" style="margin-bottom:2px; line-height:1.2;">Status</div>' +
        '<div style="display:flex; align-items:center; justify-content:space-between; width:100%; min-height:18px; box-sizing:border-box; flex-wrap:nowrap; overflow:visible;">' +
          '<span class="font-bold text-xs uppercase" style="color:#A5B4FC !important; line-height:1.2; display:inline-block;">' +
            statusText +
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
  const listContainer = document.getElementById('bookingList');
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

window.changePage = function (page) {
  currentPage = page;
  renderList();
};

// =========================================
// DATE PICKER
// =========================================
function applyDefaultRangeVisual(flag) {
  isDefaultRange = flag;
  if (datePicker && datePicker.calendarContainer) {
    datePicker.calendarContainer.classList.toggle('fp-default-range', flag);
  }
}

function applyDateInputFontSize() {
  if (!datePicker) return;

  const size = window.innerWidth <= 768 ? '10px' : '';
  const targets = [
    datePicker.altInput,
    datePicker.input,
    document.getElementById('dateRangePicker')
  ];

  targets.forEach(function (el) {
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
    document.getElementById('dateRangePicker')
  ];

  els.forEach(function (el) {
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

function initDatePicker() {
  if (typeof flatpickr === 'undefined') {
    console.warn('Flatpickr tidak dimuat dari CDN');
    return;
  }

  datePicker = flatpickr('#dateRangePicker', {
    mode: 'range',
    dateFormat: 'Y-m-d',
    altInput: true,
    altFormat: 'd/m/Y',
    locale: 'id',
    disableMobile: true,
    monthSelectorType: 'static',
    appendTo: document.body,
    static: false,

    onOpen: function (selectedDates, dateStr, instance) {
      closePropertyDropdown();
      closeUnitDropdown();

      applyDefaultRangeVisual(isDefaultRange);
      applyDateInputFontSize();
      fixDatePillStacking();

      if (window.innerWidth > 768) {
        alignCalendarToPopups(instance);
        requestAnimationFrame(function () {
          if (instance.isOpen && window.innerWidth > 768) {
            alignCalendarToPopups(instance);
          }
        });
      }
    },

    onChange: function (selectedDates) {
      if (!suppressRangeVisualChange && selectedDates.length > 0) {
        applyDefaultRangeVisual(false);
      }

      if (selectedDates.length === 2 || selectedDates.length === 0) {
        currentPage = 1;
        renderList();
      }
    },

    onClose: function (selectedDates) {
      if (selectedDates.length === 1) {
        currentPage = 1;
        renderList();
      }
    }
  });

  const startOfYear = new Date(year, 0, 1);
  const endOfYear = new Date(year, 11, 31);
  datePicker.setDate([startOfYear, endOfYear], false);

  applyDefaultRangeVisual(true);

  resetFlatpickrInputStyle();
  fixDatePillStacking();

  if (datePicker.altInput) {
    datePicker.altInput.setAttribute('readonly', 'readonly');
    datePicker.altInput.setAttribute('inputmode', 'none');
    datePicker.altInput.style.cursor = 'pointer';
  }

  window.addEventListener('resize', function () {
    applyDateInputFontSize();
    fixDatePillStacking();

    if (datePicker && datePicker.isOpen && window.innerWidth > 768) {
      alignCalendarToPopups(datePicker);
    }
  });

  window.addEventListener('scroll', function () {
    if (datePicker && datePicker.isOpen && window.innerWidth > 768) {
      alignCalendarToPopups(datePicker);
    }
  }, { passive: true });
}

window.resetDateFilter = function () {
  if (datePicker) {
    suppressRangeVisualChange = true;

    const startOfYear = new Date(year, 0, 1);
    const endOfYear = new Date(year, 11, 31);
    datePicker.setDate([startOfYear, endOfYear], true);

    suppressRangeVisualChange = false;

    applyDefaultRangeVisual(true);
  } else {
    renderList();
  }
};

// =========================================
// JALANKAN
// =========================================
async function init() {
  await loadFilters();
  await loadBookings();
}

enhancePropertySelect();
enhanceUnitSelect();
initDatePicker();

revealCheckinPage();
setTimeout(revealCheckinPage, 1000);

init();