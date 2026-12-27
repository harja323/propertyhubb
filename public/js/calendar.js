function showCalendarError(msg) {
  const el = document.getElementById('calendarError');
  if (el) { el.textContent = 'Error: ' + msg; el.classList.remove('hidden'); }
  console.error('[calendar]', msg);
}

function revealCalendarPage() {
  if (window.__calendarRevealed) return;
  window.__calendarRevealed = true;

  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      document.documentElement.classList.remove('ph-page-loading');
    });
  });
}

if (typeof FullCalendar === 'undefined') {
  showCalendarError('Library gagal dimuat');
  revealCalendarPage();
  throw new Error('FC not loaded');
}

if (!requireAuth()) throw new Error('Not logged in');

// =========================================
// SEMBUNYIKAN SCROLLBAR GLOBAL (KONSISTEN)
// =========================================
if (!document.getElementById('hide-scrollbar-css')) {
  const style = document.createElement('style');
  style.id = 'hide-scrollbar-css';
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
  `;
  document.head.appendChild(style);
}

// =========================================
// LIQUID GLASS — FULLCALENDAR OVERRIDES
// =========================================
if (!document.getElementById('fc-liquid-glass-css')) {
  const fcStyle = document.createElement('style');
  fcStyle.id = 'fc-liquid-glass-css';
  fcStyle.innerHTML = `
    .fc {
      --fc-border-color: rgba(255, 255, 255, 0.08);
      --fc-page-bg-color: transparent;
      --fc-neutral-bg-color: rgba(255, 255, 255, 0.06);
      --fc-neutral-text-color: #E2E8F0;
      --fc-today-bg-color: rgba(99, 102, 241, 0.10);
      --fc-highlight-color: rgba(99, 102, 241, 0.15);
      --fc-now-indicator-color: #F43F5E;
      --fc-event-text-color: #FFFFFF;

      --fc-button-bg-color: rgba(255, 255, 255, 0.06);
      --fc-button-border-color: rgba(255, 255, 255, 0.12);
      --fc-button-text-color: #E2E8F0;
      --fc-button-hover-bg-color: rgba(255, 255, 255, 0.12);
      --fc-button-hover-border-color: rgba(255, 255, 255, 0.20);
      --fc-button-active-bg-color: rgba(255, 255, 255, 0.16);
      --fc-button-active-border-color: rgba(255, 255, 255, 0.24);
      color: #E2E8F0;
      max-width: 100% !important;
    }

    .fc .fc-view-harness,
    .fc .fc-view-harness-active,
    .fc .fc-scrollgrid,
    .fc .fc-scrollgrid-section,
    .fc .fc-scrollgrid-section > table {
      max-width: 100% !important;
      width: 100% !important;
    }

    .fc .fc-scrollgrid {
      table-layout: fixed !important;
      border-radius: 18px !important;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.08) !important;
      background: transparent !important;
    }

    .fc .fc-daygrid-event-harness,
    .fc .fc-daygrid-event-harness-abs,
    .fc .fc-daygrid-event {
      min-width: 0 !important;
      max-width: none !important;
    }

    .fc .fc-daygrid-event {
      overflow: hidden !important;
      background: transparent !important;
      border-radius: 0 !important;
      box-shadow: none !important;
    }

    .fc .fc-event-main {
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      white-space: nowrap !important;
      display: flex !important;
      align-items: flex-end !important;
      background: transparent !important;
      color: #F8FAFC !important;
      font-size: 8.5px !important;
      line-height: 12px !important;
      font-weight: 700 !important;
    }

    .fc .fc-event-title {
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      white-space: nowrap !important;
      font-size: 8.5px !important;
      line-height: 12px !important;
    }

    .fc .fc-toolbar-title,
    .fc .fc-col-header-cell-cushion,
    .fc .fc-daygrid-day-number,
    .fc .fc-multimonth-title,
    .fc .fc-list-day-text,
    .fc .fc-list-day-side-text {
      color: #E2E8F0 !important;
      font-weight: 700;
    }

    .fc .fc-day-other .fc-daygrid-day-number,
    .fc .fc-day-other .fc-multimonth-daygrid-day-number {
      opacity: 0.30;
    }

    .fc .fc-button {
      border-radius: 8px !important;
      padding: 4px 9px !important;
      font-size: 11px !important;
      backdrop-filter: blur(14px) saturate(170%);
      -webkit-backdrop-filter: blur(14px) saturate(170%);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14);
      margin: 0 !important;
    }

    .fc .fc-multimonth {
      display: flex !important;
      flex-wrap: wrap !important;
      gap: 14px !important;
      justify-content: center !important;
      border: none !important;
      background: transparent !important;
      border-radius: 0 !important;
      overflow: visible !important;
      padding: 0 !important;
    }

    .fc .fc-multimonth-month {
      flex: 1 1 calc(25% - 14px) !important;
      width: auto !important;
      min-width: 0 !important;
      max-width: 100% !important;
      border-radius: 14px !important;
      border: 1px solid rgba(255, 255, 255, 0.10) !important;
      background: rgba(255, 255, 255, 0.03) !important;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.12),
        0 8px 24px rgba(0, 0, 0, 0.35) !important;
      overflow: hidden !important;
      padding: 6px !important;
    }

    .fc .fc-multimonth-month .fc-scrollgrid {
      border: none !important;
      border-radius: 0 !important;
      box-shadow: none !important;
    }

    .fc .fc-scrollgrid-section > td,
    .fc .fc-scrollgrid-section > th {
      background: transparent !important;
    }

    .fc .fc-col-header-cell {
      background: rgba(255, 255, 255, 0.04) !important;
    }

    .fc .fc-daygrid-day:hover,
    .fc .fc-multimonth-daygrid-day:hover {
      background: rgba(255, 255, 255, 0.04) !important;
    }

    .fc .fc-list {
      border-radius: 18px !important;
      border: 1px solid rgba(255, 255, 255, 0.08) !important;
      overflow: hidden;
    }

    .fc .fc-list-day > * {
      background: rgba(255, 255, 255, 0.04) !important;
    }

    .fc .fc-list-event:hover td {
      background: rgba(255, 255, 255, 0.05) !important;
    }

    .fc-theme-standard td,
    .fc-theme-standard th {
      border-color: rgba(255, 255, 255, 0.08) !important;
    }

    .fc .fc-daygrid-more-link {
      color: #A5B4FC !important;
      font-weight: 700;
      font-size: 9px !important;
    }

    .fc .fc-popover {
      background: rgba(20, 24, 34, 0.85) !important;
      border: 1px solid rgba(255, 255, 255, 0.14) !important;
      border-radius: 14px !important;
      backdrop-filter: blur(28px) saturate(180%);
      -webkit-backdrop-filter: blur(28px) saturate(180%);
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6) !important;
      max-width: calc(100vw - 20px) !important;
    }

    .fc .fc-popover-header {
      background: rgba(255, 255, 255, 0.04) !important;
      color: #E2E8F0 !important;
    }

    .fc .fc-toolbar {
      flex-wrap: wrap !important;
      gap: 8px 10px !important;
      align-items: center;
    }

    .fc .fc-toolbar-chunk {
      display: flex !important;
      flex-wrap: wrap !important;
      align-items: center;
      gap: 6px !important;
    }

    /* ==========================================
       PC / DESKTOP: TAHUN VIEW KOMPAK
       ========================================== */
    @media (min-width: 769px) {
      .fc.fc-multiMonthYear-view .fc-event-main,
      .fc.fc-dayGridMonth-view .fc-event-main {
        font-size: 7px !important;
        font-weight: 600 !important;
      }

      .fc.fc-multiMonthYear-view .fc-event-title,
      .fc.fc-dayGridMonth-view .fc-event-title {
        font-size: 7px !important;
      }

      .fc.fc-multiMonthYear-view .fc-daygrid-day-frame {
        min-height: 36px !important;
        max-height: 42px !important;
        padding: 1px 2px !important;
      }

      .fc.fc-multiMonthYear-view .fc-daygrid-day-number {
        font-size: 9px !important;
        font-weight: 600 !important;
        padding: 2px 4px !important;
        color: #CBD5E1 !important;
        z-index: 10;
      }

      .fc.fc-multiMonthYear-view .fc-col-header-cell-cushion {
        font-size: 9px !important;
        padding: 3px 0 !important;
        color: #94A3B8 !important;
      }

      .fc .fc-multimonth-title {
        font-size: 12px !important;
        padding: 4px 0 6px !important;
        color: #E2E8F0 !important;
      }

      .fc.fc-multiMonthYear-view .fc-daygrid-event {
        height: 16px !important;
        min-height: 16px !important;
        line-height: 12px !important;
        margin: 1px 2px 0 2px !important;
        padding: 0 2px 2px 2px !important;
        border-bottom-width: 3px !important;
        border-bottom-style: solid !important;
      }

      .fc.fc-multiMonthYear-view .fc-event-main {
        height: 13px !important;
        line-height: 12px !important;
        padding: 0 2px !important;
        font-size: 1px !important;
        font-weight: 400 !important;
        color: #F8FAFC !important;
      }

      .fc.fc-multiMonthYear-view .fc-event-title {
        font-size: 1px !important;
        line-height: 12px !important;
      }
    }

    /* ==========================================
       HP: TOOLBAR 2 BARIS + EVENT STRIP
       ========================================== */
    @media (max-width: 768px) {
      .fc .fc-toolbar {
        display: flex !important;
        flex-direction: row !important;
        flex-wrap: wrap !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 6px 8px !important;
      }

      .fc .fc-toolbar-chunk:nth-child(1) {
        order: 1 !important;
        display: flex !important;
        align-items: center !important;
        gap: 4px !important;
      }

      .fc .fc-toolbar-chunk:nth-child(2) {
        order: 2 !important;
        margin-left: auto !important;
        display: flex !important;
        justify-content: flex-end !important;
      }

      .fc .fc-toolbar-chunk:nth-child(3) {
        order: 3 !important;
        flex: 0 0 100% !important;
        display: flex !important;
        justify-content: flex-end !important;
        gap: 4px !important;
        margin-top: 2px !important;
      }

      .fc .fc-toolbar-title {
        font-size: 14px !important;
        margin: 0 !important;
        text-align: right !important;
        white-space: nowrap !important;
      }

      .fc .fc-button {
        padding: 4px 7px !important;
        font-size: 10px !important;
        border-radius: 7px !important;
      }

      .fc .fc-multimonth {
        gap: 12px !important;
      }

      .fc .fc-multimonth-month {
        flex: 1 1 100% !important;
        width: 100% !important;
        min-width: 0 !important;
        padding: 4px !important;
      }

      .fc .fc-dayGridMonth-view .fc-daygrid-day-frame {
        min-height: 48px !important;
        max-height: none !important;
        padding: 1px 2px !important;
      }

      .fc .fc-dayGridMonth-view .fc-daygrid-day-number {
        font-size: 9px !important;
        font-weight: 500 !important;
        padding: 2px 4px !important;
        color: #94A3B8 !important;
        z-index: 10;
      }

      .fc .fc-col-header-cell-cushion {
        font-size: 9px !important;
        padding: 3px 0 !important;
        color: #CBD5E1 !important;
      }

      .fc .fc-dayGridMonth-view .fc-daygrid-event {
        height: 16px !important;
        min-height: 16px !important;
        line-height: 12px !important;
        margin: 1px 1px 0 1px !important;
        padding: 0 2px 2px 2px !important;
        border-bottom-width: 3px !important;
        border-bottom-style: solid !important;
      }

      .fc .fc-dayGridMonth-view .fc-event-main {
        height: 13px !important;
        line-height: 12px !important;
        padding: 0 2px !important;
        font-size: 8.5px !important;
        font-weight: 700 !important;
        color: #F8FAFC !important;
      }

      .fc .fc-dayGridMonth-view .fc-event-title {
        font-size: 8.5px !important;
        line-height: 12px !important;
      }

      .fc .fc-popover {
        left: 10px !important;
        right: 10px !important;
        width: auto !important;
      }
    }
  `;
  document.head.appendChild(fcStyle);
}

// =========================================
// AUTO-FIX LEGENDA 1 BARIS DI HP
// =========================================
function fixLegendBar() {
  const divs = document.querySelectorAll('div');
  for (const el of divs) {
    const txt = (el.textContent || '').trim();
    if (/^legenda/i.test(txt) && el.children.length >= 4) {
      el.classList.add('legend-bar-fixed');
      if (!document.getElementById('legend-bar-fix-css')) {
        const s = document.createElement('style');
        s.id = 'legend-bar-fix-css';
        s.innerHTML = `
          .legend-bar-fixed {
            display: flex !important;
            flex-wrap: nowrap !important;
            align-items: center !important;
            gap: 20px !important;
            overflow-x: auto !important;
            white-space: nowrap !important;
          }
          .legend-bar-fixed > div {
            display: inline-flex !important;
            align-items: center !important;
            gap: 6px !important;
            flex-shrink: 0 !important;
            white-space: nowrap !important;
          }
          .legend-bar-fixed > span {
            flex-shrink: 0 !important;
          }
          @media (max-width: 640px) {
            .legend-bar-fixed {
              gap: 8px !important;
              padding: 8px 10px !important;
            }
            .legend-bar-fixed > div {
              gap: 4px !important;
            }
            .legend-bar-fixed span {
              font-size: 9.5px !important;
            }
            .legend-bar-fixed > div > span:first-child {
              width: 7px !important;
              height: 7px !important;
              border-radius: 2px !important;
            }
          }
        `;
        document.head.appendChild(s);
      }
      break;
    }
  }
}

const OTA_COLORS = {
  airbnb:  { bg: '#FF5A5F', light: '#FFEEEF', label: 'Airbnb' },
  booking: { bg: '#003580', light: '#E5EEF9', label: 'Booking.com' },
  agoda:   { bg: '#5B2C87', light: '#F3E8F9', label: 'Agoda' },
  trip:    { bg: '#287DFA', light: '#E5F0FF', label: 'Trip.com' },
  manual:  { bg: '#64748B', light: '#F1F5F9', label: 'Manual' }
};

let allUnits = [];
let calendar = null;
let currentUnits = [];
let currentProperties = [];

function toLocalYMD(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ==========================================
// DROPDOWN PROPERTI
// ==========================================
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

  const list = document.createElement('div');
  list.id = 'propertyPickerList';

  list.style.cssText = `
    max-height: 230px;
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    gap: 4px;
    background: transparent;
  `;

  list.style.scrollbarWidth = 'none';
  list.style.msOverflowStyle = 'none';

  const scrollbarStyle = document.createElement('style');
  scrollbarStyle.textContent = `
    #propertyPickerList::-webkit-scrollbar {
      display: none;
      width: 0;
    }
  `;
  document.head.appendChild(scrollbarStyle);

  dropdown.appendChild(list);
  document.body.appendChild(dropdown);

  dropdown.addEventListener('wheel', function(event) {
    event.stopPropagation();

    const target = event.target.closest('#propertyPickerList');

    if (!target) {
      event.preventDefault();
      return;
    }

    const atTop = target.scrollTop <= 0;
    const atBottom =
      target.scrollTop + target.clientHeight >= target.scrollHeight;

    if (
      (event.deltaY < 0 && atTop) ||
      (event.deltaY > 0 && atBottom)
    ) {
      event.preventDefault();
    }
  }, { passive: false });

  document.addEventListener('click', function(event) {
    if (
      !dropdown.contains(event.target) &&
      !event.target.closest('#filterPropertyTrigger')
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

function openPropertyDropdown(properties) {
  createPropertyDropdown();

  const dropdown = document.getElementById('propertyPickerDropdown');
  const list = document.getElementById('propertyPickerList');
  const propertySelect = document.getElementById('filterProperty');
  const trigger = document.getElementById('filterPropertyTrigger');

  const anchor = trigger || propertySelect;
  const rect = anchor.getBoundingClientRect();

  const maxWidth = window.innerWidth - 20;
  const dropdownWidth = Math.min(rect.width, maxWidth);

  let left = rect.left;
  let top = rect.bottom + 8;

  if (left + dropdownWidth > window.innerWidth - 10) {
    left = window.innerWidth - dropdownWidth - 10;
  }

  left = Math.max(10, left);

  const estimatedHeight = Math.min(250, 16 + (properties.length + 1) * 48);

  if (top + estimatedHeight > window.innerHeight - 10) {
    top = window.innerHeight - estimatedHeight - 10;
  }

  top = Math.max(10, top);

  dropdown.style.width = dropdownWidth + 'px';
  dropdown.style.left = left + 'px';
  dropdown.style.top = top + 'px';

  list.innerHTML = '';

  properties.forEach(function(p) {
    const isSelected = propertySelect.value === String(p.id);

    const button = document.createElement('button');

    button.type = 'button';
    button.textContent = (isSelected ? '▸ ' : '') + p.name;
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
      const selectedNow = propertySelect.value === String(p.id);
      button.style.backgroundColor =
        selectedNow ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.04)';
      button.style.borderColor =
        selectedNow ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.04)';
    });

    button.addEventListener('click', function() {
      propertySelect.value = String(p.id);
      updatePropertyTriggerLabel();
      closePropertyDropdown();

      propertySelect.dispatchEvent(
        new Event('change', { bubbles: true })
      );
    });

    list.appendChild(button);
  });

  dropdown.style.display = 'flex';
}

// ==========================================
// TRIGGER PROPERTI
// ==========================================
function enhancePropertySelect() {
  const sel = document.getElementById('filterProperty');
  if (!sel || document.getElementById('filterPropertyTrigger')) return;

  const parent = sel.parentElement;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'filterPropertyTrigger';
  btn.className = sel.className;

  btn.style.cssText = `
    display: flex;
    align-items: center;
    justify-content: space-between;
    text-align: left;
    cursor: pointer;
    padding: 10px 12px;
    min-height: 42px;
    height: 42px;
    font-size: 14px;
    font-weight: 600;
    border-radius: 0.9rem;
    box-sizing: border-box;
    background: linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 100%);
    border: 1px solid rgba(255,255,255,0.14);
    backdrop-filter: blur(16px) saturate(170%);
    -webkit-backdrop-filter: blur(16px) saturate(170%);
    box-shadow:
      inset 0 1px 0 rgba(255,255,255,0.14),
      inset 0 -1px 0 rgba(0,0,0,0.45);
    color: #F8FAFC;
  `;

  const label = document.createElement('span');
  label.id = 'filterPropertyLabel';
  label.style.cssText = 'overflow:hidden; text-overflow:ellipsis; white-space:nowrap;';

  const arrow = document.createElement('span');
  arrow.textContent = '▼';
  arrow.style.cssText = 'opacity:.6; font-size:10px; margin-left:8px; flex-shrink:0;';

  btn.appendChild(label);
  btn.appendChild(arrow);

  btn.addEventListener('click', function(e) {
    e.stopPropagation();

    const dropdown = document.getElementById('propertyPickerDropdown');

    if (dropdown && dropdown.style.display === 'flex') {
      closePropertyDropdown();
      return;
    }

    closeUnitDropdown();

    if (currentProperties.length > 0) {
      openPropertyDropdown(currentProperties);
    }
  });

  parent.insertBefore(btn, sel);
  sel.style.display = 'none';

  updatePropertyTriggerLabel();
}

function updatePropertyTriggerLabel() {
  const sel = document.getElementById('filterProperty');
  const label = document.getElementById('filterPropertyLabel');

  if (!sel || !label) return;

  const selected = sel.options[sel.selectedIndex];
  label.textContent = selected ? selected.textContent : 'Pilih Properti';
}

// ==========================================
// DROPDOWN UNIT
// ==========================================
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

  const list = document.createElement('div');
  list.id = 'unitPickerList';

  list.style.cssText = `
    max-height: 230px;
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    gap: 4px;
    background: transparent;
  `;

  list.style.scrollbarWidth = 'none';
  list.style.msOverflowStyle = 'none';

  const scrollbarStyle = document.createElement('style');
  scrollbarStyle.textContent = `
    #unitPickerList::-webkit-scrollbar {
      display: none;
      width: 0;
    }
  `;
  document.head.appendChild(scrollbarStyle);

  dropdown.appendChild(list);
  document.body.appendChild(dropdown);

  dropdown.addEventListener('wheel', function(event) {
    event.stopPropagation();

    const target = event.target.closest('#unitPickerList');

    if (!target) {
      event.preventDefault();
      return;
    }

    const atTop = target.scrollTop <= 0;
    const atBottom =
      target.scrollTop + target.clientHeight >= target.scrollHeight;

    if (
      (event.deltaY < 0 && atTop) ||
      (event.deltaY > 0 && atBottom)
    ) {
      event.preventDefault();
    }
  }, { passive: false });

  document.addEventListener('click', function(event) {
    if (
      !dropdown.contains(event.target) &&
      !event.target.closest('#filterUnitTrigger') &&
      !event.target.closest('#filterPropertyTrigger')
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
  const unitSelect = document.getElementById('filterUnit');
  const trigger = document.getElementById('filterUnitTrigger');

  const anchor = trigger || unitSelect;
  const rect = anchor.getBoundingClientRect();

  const maxWidth = window.innerWidth - 20;
  const dropdownWidth = Math.min(rect.width, maxWidth);

  let left = rect.left;
  let top = rect.bottom + 8;

  if (left + dropdownWidth > window.innerWidth - 10) {
    left = window.innerWidth - dropdownWidth - 10;
  }

  left = Math.max(10, left);

  const estimatedHeight = Math.min(280, 50 + units.length * 48);

  if (top + estimatedHeight > window.innerHeight - 10) {
    top = window.innerHeight - estimatedHeight - 10;
  }

  top = Math.max(10, top);

  dropdown.style.width = dropdownWidth + 'px';
  dropdown.style.left = left + 'px';
  dropdown.style.top = top + 'px';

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
      const selectedNow = unitSelect.value === value;
      button.style.backgroundColor =
        selectedNow ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.04)';
      button.style.borderColor =
        selectedNow ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.04)';
    });

    button.addEventListener('click', function() {
      unitSelect.value = value;
      updateUnitTriggerLabel();
      closeUnitDropdown();

      if (calendar) calendar.refetchEvents();
    });

    container.appendChild(button);
  }

  units.forEach(function(u) {
    addOptionTo(
      list,
      'Unit ' + u.name + (u.type ? ' (' + u.type + ')' : ''),
      String(u.id)
    );
  });

  dropdown.style.display = 'flex';
}

// ==========================================
// TRIGGER UNIT
// ==========================================
function enhanceUnitSelect() {
  const sel = document.getElementById('filterUnit');
  if (!sel || document.getElementById('filterUnitTrigger')) return;

  const parent = sel.parentElement;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'filterUnitTrigger';
  btn.className = sel.className;

  btn.style.cssText = `
    display: flex;
    align-items: center;
    justify-content: space-between;
    text-align: left;
    cursor: pointer;
    padding: 10px 12px;
    min-height: 42px;
    height: 42px;
    font-size: 14px;
    font-weight: 600;
    border-radius: 0.9rem;
    box-sizing: border-box;
    background: linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 100%);
    border: 1px solid rgba(255,255,255,0.14);
    backdrop-filter: blur(16px) saturate(170%);
    -webkit-backdrop-filter: blur(16px) saturate(170%);
    box-shadow:
      inset 0 1px 0 rgba(255,255,255,0.14),
      inset 0 -1px 0 rgba(0,0,0,0.45);
    color: #F8FAFC;
  `;

  const label = document.createElement('span');
  label.id = 'filterUnitLabel';
  label.style.cssText = 'overflow:hidden; text-overflow:ellipsis; white-space:nowrap;';

  const arrow = document.createElement('span');
  arrow.textContent = '▼';
  arrow.style.cssText = 'opacity:.6; font-size:10px; margin-left:8px; flex-shrink:0;';

  btn.appendChild(label);
  btn.appendChild(arrow);

  btn.addEventListener('click', function(e) {
    e.stopPropagation();

    const dropdown = document.getElementById('unitPickerDropdown');

    if (dropdown && dropdown.style.display === 'flex') {
      closeUnitDropdown();
      return;
    }

    if (currentUnits.length > 0) {
      openUnitDropdown(currentUnits);
    }
  });

  parent.insertBefore(btn, sel);
  sel.style.display = 'none';

  updateUnitTriggerLabel();
}

function updateUnitTriggerLabel() {
  const sel = document.getElementById('filterUnit');
  const label = document.getElementById('filterUnitLabel');

  if (!sel || !label) return;

  const selected = sel.options[sel.selectedIndex];
  label.textContent = selected ? selected.textContent : 'Pilih Unit';
}

// ==========================================
// 1. LOAD FILTER
// ==========================================
async function loadFilters() {
  try {
    const props = await apiFetch('/api/properties');
    const propSelect = document.getElementById('filterProperty');
    propSelect.innerHTML = '';

    const propList = props.data || [];
    currentProperties = propList;

    if (propList.length === 0) {
      propSelect.innerHTML = '<option value="">Belum ada properti</option>';
      updatePropertyTriggerLabel();

      document.getElementById('filterUnit').innerHTML = '<option value="">-</option>';
      updateUnitTriggerLabel();

      return;
    }

    propList.forEach(function(p) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      propSelect.appendChild(opt);
    });

    propSelect.value = propList[0].id;
    updatePropertyTriggerLabel();

    await loadUnitsForProperty(propList[0].id, false);

    propSelect.addEventListener('change', async function() {
      updatePropertyTriggerLabel();
      closePropertyDropdown();

      await loadUnitsForProperty(this.value, true);

      if (calendar) calendar.refetchEvents();
    });

    document.getElementById('filterUnit').addEventListener('change', function() {
      updateUnitTriggerLabel();

      if (calendar) calendar.refetchEvents();
    });

  } catch (err) {
    console.error('loadFilters:', err);
  }
}

async function loadUnitsForProperty(propertyId, showDropdown = false) {
  const unitSelect = document.getElementById('filterUnit');
  unitSelect.innerHTML = '<option value="">Memuat unit...</option>';
  updateUnitTriggerLabel();

  if (!propertyId) return;

  try {
    const units = await apiFetch('/api/units?propertyId=' + propertyId);
    const unitList = units.data || [];
    currentUnits = unitList;

    unitSelect.innerHTML = '';

    if (unitList.length === 0) {
      unitSelect.innerHTML = '<option value="">Belum ada unit</option>';
      updateUnitTriggerLabel();
      closeUnitDropdown();
      return;
    }

    unitList.forEach(function(u) {
      const opt = document.createElement('option');
      opt.value = u.id;
      opt.textContent = 'Unit ' + u.name + (u.type ? ' (' + u.type + ')' : '');
      unitSelect.appendChild(opt);
    });

    unitSelect.value = unitList[0].id;
    updateUnitTriggerLabel();

    if (showDropdown) {
      openUnitDropdown(unitList);
    } else {
      closeUnitDropdown();
    }

  } catch (err) {
    console.error('loadUnitsForProperty:', err);
    unitSelect.innerHTML = '<option value="">Gagal memuat</option>';
    updateUnitTriggerLabel();
  }
}

// ==========================================
// 2. FETCH EVENT
// ==========================================
async function fetchEvents(info, successCallback, failureCallback) {
  try {
    let url = '/api/calendar?from=' + info.startStr.slice(0, 10) + '&to=' + info.endStr.slice(0, 10);
    const propId = document.getElementById('filterProperty').value;
    const unitId = document.getElementById('filterUnit').value;

    if (unitId) {
      url += '&unitId=' + unitId;
    } else if (propId) {
      url += '&propertyId=' + propId;
    }

    const res = await apiFetch(url);

    const events = (res.data.events || []).map(function(ev) {
      return {
        id: ev.id,
        title: ev.title,
        start: toLocalYMD(ev.start),
        end: toLocalYMD(ev.end),
        allDay: true,
        backgroundColor: 'transparent',
        borderColor: 'transparent',
        textColor: '#F8FAFC',
        extendedProps: ev.extendedProps
      };
    });

    successCallback(events);
  } catch (err) {
    failureCallback(err);
  }
}

// ==========================================
// 3. MODAL
// ==========================================
function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

window.closeEventModal = function() {
  const modal = document.getElementById('modalEvent');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
};

function openEventModal(props, startStr, endStr) {
  const modal = document.getElementById('modalEvent');
  const ota = OTA_COLORS[props.source] || OTA_COLORS.manual;

  document.getElementById('modalAccent').style.background = ota.bg;

  const badge = document.getElementById('modalSourceBadge');
  badge.textContent = ota.label;
  badge.style.background = ota.light;
  badge.style.color = ota.bg;

  document.getElementById('modalUnitName').textContent = 'Unit ' + (props.unitName || '-');
  document.getElementById('modalGuest').textContent = props.guestName || 'Tamu dari ' + ota.label;
  document.getElementById('modalCheckIn').textContent = formatDate(startStr);
  document.getElementById('modalCheckOut').textContent = formatDate(endStr);

  const statusEl = document.getElementById('modalStatus');
  statusEl.textContent = props.status;

  if (props.status === 'checked_in') statusEl.style.color = '#10B981';
  else if (props.status === 'checked_out') statusEl.style.color = '#94A3B8';
  else statusEl.style.color = '#A5B4FC';

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

// ==========================================
// 4. INIT
// ==========================================
async function initApp() {
  fixLegendBar();
  enhancePropertySelect();
  enhanceUnitSelect();

  // Buka kunci layar SEBELUM nunggu API
  revealCalendarPage();

  await loadFilters();

  try {
    const calendarEl = document.getElementById('calendar');
    const isDesktop = window.innerWidth >= 768;

    calendar = new FullCalendar.Calendar(calendarEl, {
      initialView: isDesktop ? 'multiMonthYear' : 'dayGridMonth',
      multiMonthMaxColumns: 4,
      multiMonthMinWidth: 200,
      showNonCurrentDates: true,
      fixedWeekCount: false,
      dayMaxEvents: true,

      titleRangeSeparator: ' - ',

      headerToolbar: {
        left: 'prev,next today',
        center: 'title',
        right: isDesktop ? 'multiMonthYear,dayGridMonth,listWeek' : 'dayGridMonth,listWeek'
      },

      locale: 'id',
      buttonText: {
        today: 'Hari Ini',
        month: 'Bulan',
        week: 'Agenda',
        year: 'Tahun'
      },

      height: 'auto',
      contentHeight: 'auto',
      expandRows: false,
      events: fetchEvents,
      eventDisplay: 'block',

      eventDidMount: function(info) {
        const source = info.event.extendedProps.source;
        const ota = OTA_COLORS[source] || OTA_COLORS.manual;
        const otaColor = ota.bg;

        if (info.view.type !== 'listWeek') {
          info.el.style.setProperty('background', 'transparent', 'important');
          info.el.style.setProperty('background-color', 'transparent', 'important');
          info.el.style.setProperty('border-top', 'none', 'important');
          info.el.style.setProperty('border-left', 'none', 'important');
          info.el.style.setProperty('border-right', 'none', 'important');
          info.el.style.setProperty('border-bottom', '3px solid ' + otaColor, 'important');
          info.el.style.setProperty('border-radius', '0', 'important');
          info.el.style.setProperty('box-shadow', 'none', 'important');
          info.el.style.setProperty('color', '#F8FAFC', 'important');

          const mainEl = info.el.querySelector('.fc-event-main');
          if (mainEl) {
            mainEl.style.setProperty('background', 'transparent', 'important');
            mainEl.style.setProperty('color', '#F8FAFC', 'important');
          }
        }

        if (!info.isStart) {
          const titleEl = info.el.querySelector('.fc-event-title');
          if (titleEl) titleEl.innerHTML = '&nbsp;';
        }

        if (info.view.type === 'listWeek') {
          info.el.style.setProperty('border-left', '4px solid ' + otaColor, 'important');
        }
      },

      eventClick: function(info) {
        const props = info.event.extendedProps;
        openEventModal(props, info.event.startStr, info.event.endStr);
      }
    });

    calendar.render();

    window.addEventListener('resize', function() {
      if (calendar) calendar.updateSize();
    });

  } catch (err) {
    showCalendarError('Gagal render kalender: ' + err.message);
  }
}

initApp();
setTimeout(revealCalendarPage, 1200);