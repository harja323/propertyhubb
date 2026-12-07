function showCalendarError(msg) {
  const el = document.getElementById('calendarError');
  if (el) { el.textContent = 'Error: ' + msg; el.classList.remove('hidden'); }
  console.error('[calendar]', msg);
}

if (typeof FullCalendar === 'undefined') { showCalendarError('Library gagal dimuat'); throw new Error('FC not loaded'); }
if (!requireAuth()) throw new Error('Not logged in');

const OTA_COLORS = {
  airbnb:  { bg: '#FF5A5F', light: '#FFEEEF', label: 'Airbnb' },
  booking: { bg: '#003580', light: '#E5EEF9', label: 'Booking.com' },
  agoda:   { bg: '#5B2C87', light: '#F3E8F9', label: 'Agoda' },
  trip:    { bg: '#287DFA', light: '#E5F0FF', label: 'Trip.com' },
  manual:  { bg: '#64748B', light: '#F1F5F9', label: 'Manual' }
};

let allUnits = [];
let calendar = null;

// FUNGSI BARU: Mengubah tanggal UTC ke format lokal YYYY-MM-DD agar tidak geser
function toLocalYMD(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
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
    if (propList.length === 0) {
      propSelect.innerHTML = '<option value="">Belum ada properti</option>';
      document.getElementById('filterUnit').innerHTML = '<option value="">-</option>';
      return;
    }

    propList.forEach(function (p) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      propSelect.appendChild(opt);
    });

    propSelect.value = propList[0].id;
    await loadUnitsForProperty(propList[0].id);

    propSelect.addEventListener('change', async function () {
      await loadUnitsForProperty(this.value);
      if (calendar) calendar.refetchEvents();
    });

    document.getElementById('filterUnit').addEventListener('change', function () {
      if (calendar) calendar.refetchEvents();
    });

  } catch (err) {
    console.error('loadFilters:', err);
  }
}

async function loadUnitsForProperty(propertyId) {
  const unitSelect = document.getElementById('filterUnit');
  unitSelect.innerHTML = '<option value="">Memuat unit...</option>';
  
  if (!propertyId) return;
  
  try {
    const units = await apiFetch('/api/units?propertyId=' + propertyId);
    const unitList = units.data || [];
    unitSelect.innerHTML = '';
    
    if (unitList.length === 0) {
      unitSelect.innerHTML = '<option value="">Belum ada unit</option>';
      return;
    }
    
    unitList.forEach(function (u) {
      const opt = document.createElement('option');
      opt.value = u.id;
      opt.textContent = 'Unit ' + u.name + (u.type ? ' (' + u.type + ')' : '');
      unitSelect.appendChild(opt);
    });
    
    unitSelect.value = unitList[0].id;
    
  } catch (err) {
    console.error('loadUnitsForProperty:', err);
    unitSelect.innerHTML = '<option value="">Gagal memuat</option>';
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
    
    const events = (res.data.events || []).map(function (ev) {
      return {
        id: ev.id, 
        title: ev.title, 
        start: toLocalYMD(ev.start), // KUNCI PERBAIKANNYA DI SINI
        end: toLocalYMD(ev.end),     // KUNCI PERBAIKANNYA DI SINI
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
  return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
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
      
      // =======================================================
      // INI DIA TAMBAHANNYA BRO: Maksa pakai strip biasa (-)
      // Biar browser di Railway nggak salah baca jadi alien (â€“)
      titleRangeSeparator: ' - ', 
      // =======================================================

      headerToolbar: {
        left: 'prev,next today', 
        center: 'title', 
        right: isDesktop ? 'multiMonthYear,dayGridMonth,listWeek' : 'dayGridMonth,listWeek'
      },
      locale: 'id',
      buttonText: { today: 'Hari Ini', month: 'Bulan', week: 'Agenda', year: 'Tahun' },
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
      eventClick: function (info) {
        const props = info.event.extendedProps;
        // Kirim format start & end yang sudah lokal
        openEventModal(props, info.event.startStr, info.event.endStr);
      }
    });
    
    calendar.render();
    
  } catch (err) {
    showCalendarError('Gagal render kalender: ' + err.message);
  }
}

initApp();