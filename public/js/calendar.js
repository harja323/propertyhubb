function showCalendarError(msg) {
  const el = document.getElementById('calendarError');
  if (el) { el.textContent = 'Error: ' + msg; el.classList.remove('hidden'); }
  console.error('[calendar]', msg);
}

if (typeof FullCalendar === 'undefined') { showCalendarError('Library gagal dimuat'); throw new Error('FC not loaded'); }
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

// FUNGSI: Mengubah tanggal UTC ke format lokal YYYY-MM-DD agar tidak geser
function toLocalYMD(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ==========================================
// DROPDOWN PROPERTI (POPUP: SCROLL 5 ITEM)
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

  const list = document.createElement('div');
  list.id = 'propertyPickerList';

  list.style.cssText = `
    max-height: 230px;
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    gap: 4px;
    background-color: #1E293B;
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

  // MENCEGAH SCROLL POPUP DITERUSKAN KE KALENDER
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

  if (dropdown) {
    dropdown.style.display = 'none';
  }
}

function openPropertyDropdown(properties) {
  createPropertyDropdown();

  const dropdown = document.getElementById('propertyPickerDropdown');
  const list = document.getElementById('propertyPickerList');
  const propertySelect = document.getElementById('filterProperty');

  const rect = propertySelect.getBoundingClientRect();
  const dropdownWidth = rect.width;

  let left = rect.left;
  let top = rect.bottom + 8;

  if (left + dropdownWidth > window.innerWidth - 10) {
    left = window.innerWidth - dropdownWidth - 10;
  }

  left = Math.max(10, left);

  const estimatedHeight = Math.min(250, 16 + properties.length * 48);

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

    button.addEventListener('mouseenter', function() {
      button.style.backgroundColor = '#334155';
    });

    button.addEventListener('mouseleave', function() {
      button.style.backgroundColor =
        propertySelect.value === String(p.id) ? '#334155' : '#1E293B';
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

  dropdown.style.display = 'block';
}

// ==========================================
// TOMBOL TRIGGER PROPERTI DI ATAS SELECT ASLI
// ==========================================
function enhancePropertySelect() {
  const sel = document.getElementById('filterProperty');
  if (!sel || document.getElementById('filterPropertyTrigger')) return;

  const parent = sel.parentElement;
  parent.style.position = 'relative';

  sel.style.opacity = '0';
  sel.style.pointerEvents = 'none';
  sel.style.position = 'absolute';
  sel.style.inset = '0';
  sel.style.width = '100%';
  sel.style.height = '100%';
  sel.tabIndex = -1;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'filterPropertyTrigger';
  btn.className = sel.className;

  btn.style.cssText = `
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    text-align: left;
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

    if (dropdown && dropdown.style.display === 'block') {
      closePropertyDropdown();
      return;
    }

    closeUnitDropdown();

    if (currentProperties.length > 0) {
      openPropertyDropdown(currentProperties);
    }
  });

  parent.appendChild(btn);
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
// DROPDOWN UNIT (POPUP: SCROLL 5 ITEM)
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

  const list = document.createElement('div');
  list.id = 'unitPickerList';

  list.style.cssText = `
    max-height: 230px;
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    gap: 4px;
    background-color: #1E293B;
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

  // MENCEGAH SCROLL POPUP DITERUSKAN KE KALENDER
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
    const propertySelect = document.getElementById('filterProperty');

    if (
      !dropdown.contains(event.target) &&
      !propertySelect.contains(event.target) &&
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

  if (dropdown) {
    dropdown.style.display = 'none';
  }
}

function openUnitDropdown(units) {
  createUnitDropdown();

  const dropdown = document.getElementById('unitPickerDropdown');
  const list = document.getElementById('unitPickerList');
  const unitSelect = document.getElementById('filterUnit');

  const rect = unitSelect.getBoundingClientRect();
  const dropdownWidth = rect.width;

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

    button.addEventListener('mouseenter', function() {
      button.style.backgroundColor = '#334155';
    });

    button.addEventListener('mouseleave', function() {
      button.style.backgroundColor =
        unitSelect.value === value ? '#334155' : '#1E293B';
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

  dropdown.style.display = 'block';
}

// ==========================================
// TOMBOL TRIGGER UNIT DI ATAS SELECT ASLI
// ==========================================
function enhanceUnitSelect() {
  const sel = document.getElementById('filterUnit');
  if (!sel || document.getElementById('filterUnitTrigger')) return;

  const parent = sel.parentElement;
  parent.style.position = 'relative';

  sel.style.opacity = '0';
  sel.style.pointerEvents = 'none';
  sel.style.position = 'absolute';
  sel.style.inset = '0';
  sel.style.width = '100%';
  sel.style.height = '100%';
  sel.tabIndex = -1;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'filterUnitTrigger';
  btn.className = sel.className;

  btn.style.cssText = `
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    text-align: left;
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

    if (dropdown && dropdown.style.display === 'block') {
      closeUnitDropdown();
      return;
    }

    if (currentUnits.length > 0) {
      openUnitDropdown(currentUnits);
    }
  });

  parent.appendChild(btn);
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
// 1. FUNGSI LOAD FILTER (PROPERTI & UNIT)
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
// 2. FUNGSI FETCH EVENT KE KALENDER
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
        backgroundColor: ev.backgroundColor,
        borderColor: ev.backgroundColor,
        textColor: '#fff',
        extendedProps: ev.extendedProps
      };
    });

    successCallback(events);
  } catch (err) {
    failureCallback(err);
  }
}

// ==========================================
// 3. FUNGSI MODAL & FORMATTING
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
  else if (props.status === 'checked_out') statusEl.style.color = '#64748B';
  else statusEl.style.color = '#818CF8';

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

// ==========================================
// 4. INISIALISASI UTAMA
// ==========================================
async function initApp() {
  enhancePropertySelect();
  enhanceUnitSelect();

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
        if (!info.isStart) {
          const titleEl = info.el.querySelector('.fc-event-title');

          if (titleEl) {
            titleEl.innerHTML = '&nbsp;';
          }
        }

        if (info.view.type === 'listWeek') {
          const source = info.event.extendedProps.source;
          const color = OTA_COLORS[source] || OTA_COLORS.manual;
          info.el.style.borderLeft = '4px solid ' + color.bg;
        }
      },

      eventClick: function(info) {
        const props = info.event.extendedProps;
        openEventModal(props, info.event.startStr, info.event.endStr);
      }
    });

    calendar.render();

  } catch (err) {
    showCalendarError('Gagal render kalender: ' + err.message);
  }
}

initApp();