if (!requireAuth()) throw new Error('Not logged in');

// =========================================
// HIDE SCROLLBAR GLOBAL (KONSISTEN DGN HALAMAN LAIN)
// Pakai overflow-x: clip -> sticky header PC tetap jalan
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

function getLocalDateStr(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const now = new Date();
const todayStr = getLocalDateStr(now);

document.getElementById('todayDate').textContent = now.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
const dateBadge = document.getElementById('todayDateBadge');
if (dateBadge) dateBadge.textContent = now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

const OTA_COLORS = {
  airbnb: { bg: '#FF5A5F', label: 'Airbnb' },
  booking: { bg: '#003580', label: 'Booking.com' },
  agoda: { bg: '#5B2C87', label: 'Agoda' },
  trip: { bg: '#287DFA', label: 'Trip.com' },
  manual: { bg: '#9CA3AF', label: 'Manual' }
};

let chartOta = null, chartTrend = null;
let globalBookings = [];
let nextMonthData = [];
let currentFilteredNextMonth = [];

let agendaCurrentPage = 1;
let nextMonthCurrentPage = 1;
const CARD_PER_PAGE = 4;

Chart.defaults.font.family = "'Plus Jakarta Sans', sans-serif";
Chart.defaults.color = '#94A3B8';
Chart.defaults.font.size = 11;
Chart.defaults.font.weight = '600';

async function loadDashboard() {
  try {
    const stats = await apiFetch('/api/dashboard/stats');
    const d = stats.data;

    document.getElementById('statCheckin').textContent = d.todayCheckin;
    document.getElementById('statCheckout').textContent = d.todayCheckout;
    document.getElementById('statInHouse').textContent = d.inHouse;
    document.getElementById('statBookings').textContent = d.totalBookings;

    renderDonut(d.bySource);
    renderTrend(d.trend30);

    const bookingsRes = await apiFetch('/api/bookings');
    globalBookings = bookingsRes.data || [];

    renderTodayAgenda(globalBookings);

    try {
      const unitsRes = await apiFetch('/api/units');
      const allUnits = unitsRes.data || [];

      let allBlocks = [];
      try {
        const blocksRes = await apiFetch('/api/blocks');
        allBlocks = blocksRes.data || [];
      } catch (e) { }

      const occupiedUnits = new Set();

      globalBookings.forEach(b => {
        if (b.status === 'cancelled') return;
        const ci = getLocalDateStr(b.checkIn);
        const co = getLocalDateStr(b.checkOut);
        if (todayStr >= ci && todayStr < co) {
          occupiedUnits.add(b.unitId);
        }
      });

      allBlocks.forEach(bl => {
        const start = getLocalDateStr(bl.startDate);
        const end = getLocalDateStr(bl.endDate);
        if (todayStr >= start && todayStr < end) {
          occupiedUnits.add(bl.unitId);
        }
      });

      const availableCount = allUnits.length - occupiedUnits.size;
      document.getElementById('statAvailability').textContent = availableCount >= 0 ? availableCount : 0;

    } catch (e) {
      console.error("Gagal hitung availability:", e);
      document.getElementById('statAvailability').textContent = '-';
    }

    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = getLocalDateStr(tomorrow);

    const upcomingCount = globalBookings.filter(function(b) {
      const bStart = getLocalDateStr(b.checkIn);
      return bStart >= tomorrowStr && b.status !== 'cancelled';
    }).length;

    document.getElementById('statUpcoming').textContent = upcomingCount;

    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const nextMonthEnd = new Date(now.getFullYear(), now.getMonth() + 2, 0);
    const nextMonthStartStr = getLocalDateStr(nextMonthStart);
    const nextMonthEndStr = getLocalDateStr(nextMonthEnd);

    const nextMonthBookings = globalBookings.filter(function(b) {
      const ci = getLocalDateStr(b.checkIn);
      const co = getLocalDateStr(b.checkOut);
      const isCheckinNextMonth = ci >= nextMonthStartStr && ci <= nextMonthEndStr;
      const isCheckoutNextMonth = co >= nextMonthStartStr && co <= nextMonthEndStr;
      const isStaying = ci <= nextMonthStartStr && co >= nextMonthEndStr;
      return (isCheckinNextMonth || isCheckoutNextMonth || isStaying) && b.status !== 'cancelled';
    });

    nextMonthBookings.sort(function(a, b) { return new Date(a.checkIn) - new Date(b.checkIn); });
    nextMonthData = nextMonthBookings;
    currentFilteredNextMonth = nextMonthData;
    renderRecent(nextMonthData);

  } catch (err) {
    console.error("Dashboard Error:", err);
  }
}

function renderDonut(bySource) {
  bySource = bySource || {};

  const MAIN_OTAS = ['airbnb', 'agoda', 'trip', 'booking'];
  const listKeys = MAIN_OTAS.slice();
  if (bySource.manual && Number(bySource.manual) > 0) {
    listKeys.push('manual');
  }

  const labels = [], data = [], colors = [];
  let realTotal = 0;

  listKeys.forEach(function (key) {
    const cfg = OTA_COLORS[key];
    if (!cfg) return;
    const val = Number(bySource[key] || 0);
    labels.push(cfg.label);
    data.push(val);
    colors.push(cfg.bg);
    realTotal += val;
  });

  let topLabel = '-';
  let topCount = 0;
  if (realTotal > 0) {
    data.forEach(function (val, idx) {
      if (val > topCount) {
        topCount = val;
        topLabel = labels[idx];
      }
    });
  }

  const ctx = document.getElementById('otaChart').getContext('2d');
  if (chartOta) chartOta.destroy();

  const centerText = {
    id: 'centerText',
    beforeDraw: function(chart) {
      const width = chart.width, height = chart.height, ctx = chart.ctx;
      ctx.restore();

      const minDim = Math.min(width, height);

      if (realTotal === 0) {
        const fontSize = Math.round(minDim * 0.09);
        ctx.font = "bold " + fontSize + "px 'Plus Jakarta Sans', sans-serif";
        ctx.textBaseline = "middle";
        ctx.textAlign = "center";
        ctx.fillStyle = "#94A3B8";
        ctx.fillText("-", width / 2, height / 2);
        ctx.save();
        return;
      }

      const centerLabel = topLabel;
      let fontSize = Math.round(minDim * 0.095);
      const holeWidth = minDim * 0.70;

      ctx.font = "bold " + fontSize + "px 'Plus Jakarta Sans', sans-serif";
      while (ctx.measureText(centerLabel).width > holeWidth && fontSize > 10) {
        fontSize--;
        ctx.font = "bold " + fontSize + "px 'Plus Jakarta Sans', sans-serif";
      }

      const subFont = Math.max(9, Math.round(fontSize * 0.58));
      const gap = Math.round(fontSize * 0.25);

      const mainY = height / 2;

      ctx.font = "bold " + fontSize + "px 'Plus Jakarta Sans', sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      ctx.fillStyle = "#F8FAFC";
      ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
      ctx.shadowBlur = 6;
      ctx.fillText(centerLabel, width / 2, mainY);
      ctx.shadowBlur = 0;

      ctx.save();
    }
  };

  const chartLabels = realTotal > 0 ? labels : ['Belum ada'];
  const chartData   = realTotal > 0 ? data   : [1];
  const chartColors = realTotal > 0 ? colors : ['rgba(255,255,255,0.12)'];

  chartOta = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: chartLabels,
      datasets: [{ data: chartData, backgroundColor: chartColors, borderWidth: 0, hoverOffset: 5 }]
    },
    options: {
      cutout: '85%',
      maintainAspectRatio: false,
      plugins: { legend: { display: false } }
    },
    plugins: [centerText]
  });

  document.getElementById('otaLegend').innerHTML = labels.map(function (l, i) {
    const displayValue = data[i];
    const pct = realTotal > 0 ? Math.round((displayValue / realTotal) * 100) : 0;

    return '<div class="flex items-center justify-between">' +
      '<div class="flex items-center gap-3">' +
        '<div class="w-3 h-3 rounded-full" style="background:' + colors[i] + '"></div>' +
        '<span class="text-sm font-semibold text-gray-300">' + l + '</span>' +
      '</div>' +
      '<div class="flex items-center justify-end gap-1.5 w-[96px] shrink-0">' +
        '<span class="w-6 text-right tabular-nums text-sm font-bold text-white">' + displayValue + '</span>' +
        '<span class="w-12 text-right tabular-nums text-xs font-semibold text-slate-400">' + pct + '%</span>' +
      '</div>' +
    '</div>';
  }).join('');
}

function renderTrend(trend30) {
  const labels = trend30.map(function (t) { return t.date.slice(8); });
  const data = trend30.map(function (t) { return t.count; });

  const maxValue = Math.max(0, ...data);

  const ctx = document.getElementById('trendChart').getContext('2d');

  let gradient = ctx.createLinearGradient(0, 0, 0, 400);
  gradient.addColorStop(0, 'rgba(99, 102, 241, 0.35)');
  gradient.addColorStop(1, 'rgba(99, 102, 241, 0)');

  if (chartTrend) chartTrend.destroy();

  chartTrend = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Kamar Terisi',
        data: data,
        borderColor: '#818CF8',
        backgroundColor: gradient,
        fill: true,
        tension: 0.4,
        stepped: false,
        pointRadius: 0,
        borderWidth: 2
      }]
    },
    options: {
      maintainAspectRatio: false,

      interaction: {
        mode: 'nearest',
        intersect: false
      },

      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          enabled: true,
          backgroundColor: 'rgba(255, 255, 255, 0.10)',
          titleColor: '#CBD5E1',
          bodyColor: '#F8FAFC',
          borderColor: 'rgba(255, 255, 255, 0.20)',
          borderWidth: 1,
          padding: 12,
          displayColors: false,
          titleFont: {
            size: 11,
            weight: '600'
          },
          bodyFont: {
            size: 12,
            weight: '700'
          },
          callbacks: {
            title: function(items) {
              return 'Tanggal ' + items[0].label;
            },
            label: function(context) {
              return 'Kamar Terisi: ' + context.parsed.y;
            }
          }
        }
      },

      scales: {
        y: {
          beginAtZero: true,
          min: 0,
          max: Math.max(3, maxValue + 0.5),
          ticks: {
            stepSize: 1,
            color: '#94A3B8',
            callback: function(value) {
              return Number.isInteger(value) ? value : '';
            }
          },
          grid: {
            color: 'rgba(255, 255, 255, 0.08)'
          }
        },

        x: {
          ticks: {
            color: '#94A3B8'
          },
          grid: { display: false }
        }
      }
    }
  });
}


function buildCardPager(currentPage, totalPages, pageFnName) {
  return '<div class="flex justify-end items-center gap-2">' +
    '<button type="button" aria-label="Halaman sebelumnya" onclick="' + pageFnName + '(' + (currentPage - 1) + ')" ' +
      (currentPage === 1 ? 'disabled' : '') +
      ' class="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed">' +
      '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path></svg>' +
    '</button>' +
    '<button type="button" aria-label="Halaman berikutnya" onclick="' + pageFnName + '(' + (currentPage + 1) + ')" ' +
      (currentPage === totalPages ? 'disabled' : '') +
      ' class="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed">' +
      '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path></svg>' +
    '</button>' +
  '</div>';
}

// 🔧 Fungsi cek ESTAFET: hanya untuk Check-out hari ini yang unitnya ada Check-in baru hari ini
function isEstafetHariIni(b) {
  const isCheckOutToday = getLocalDateStr(b.checkOut) === todayStr;
  const isCheckInToday = getLocalDateStr(b.checkIn) === todayStr;

  if (!isCheckOutToday) return false;
  if (isCheckInToday) return false;
  if (!b.unitId) return false;

  return globalBookings.some(function(next) {
    return (
      String(next.id) !== String(b.id) &&
      String(next.unitId) === String(b.unitId) &&
      getLocalDateStr(next.checkIn) === todayStr &&
      next.status !== 'cancelled'
    );
  });
}


function renderTodayAgenda(bookings) {
  const div = document.getElementById('todayAgenda');
  const footer = document.getElementById('todayAgendaFooter');
  const pageInfoEl = document.getElementById('agendaPageInfo');

  if (footer) footer.innerHTML = '';
  if (pageInfoEl) pageInfoEl.textContent = '';

  const todayEvents = bookings.filter(function (b) {
    const ci = getLocalDateStr(b.checkIn);
    const co = getLocalDateStr(b.checkOut);
    return (ci === todayStr || co === todayStr) && b.status !== 'cancelled';
  });

  if (todayEvents.length === 0) {
    div.innerHTML = '<div class="flex-1 flex flex-col items-center justify-center py-8 text-center">' +
      '<div class="w-12 h-12 rounded-2xl bg-white/[0.08] border border-white/15 flex items-center justify-center mb-3 text-slate-400">' +
        '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>' +
      '</div>' +
      '<div class="text-gray-400 font-semibold text-sm">Tidak ada jadwal hari ini</div>' +
    '</div>';
    return;
  }

  const sorted = todayEvents.slice().sort(function(a, b) {
    const aIn = getLocalDateStr(a.checkIn) === todayStr ? 0 : 1;
    const bIn = getLocalDateStr(b.checkIn) === todayStr ? 0 : 1;
    if (aIn !== bIn) return aIn - bIn;
    return (a.unit && a.unit.name || '').localeCompare(b.unit && b.unit.name || '');
  });

  const totalPages = Math.ceil(sorted.length / CARD_PER_PAGE);
  if (agendaCurrentPage > totalPages) agendaCurrentPage = totalPages;
  if (agendaCurrentPage < 1) agendaCurrentPage = 1;

  const start = (agendaCurrentPage - 1) * CARD_PER_PAGE;
  const sliced = sorted.slice(start, start + CARD_PER_PAGE);

  div.innerHTML = sliced.map(function (b) {
    const color = OTA_COLORS[b.source] || OTA_COLORS.manual;
    const unitName = (b.unit && b.unit.name) || '-';
    const guest = b.guestName || 'Tamu ' + color.label;
    const isCheckIn = getLocalDateStr(b.checkIn) === todayStr;
    const action = isCheckIn ? 'Check-in' : 'Check-out';
    const actionColor = isCheckIn
      ? 'text-emerald-300 bg-emerald-500/15'
      : 'text-rose-300 bg-rose-500/15';

    const estafet = isEstafetHariIni(b);

    return '<div class="flex items-center gap-3 px-3 rounded-2xl border border-white/10 bg-white/[0.06] backdrop-blur-md" style="height:60px; flex-shrink:0;">' +

      // Badge Check-in / Check-out
      '<div class="px-2.5 py-1 rounded-md flex items-center justify-center ' + actionColor + ' font-bold text-[9px] leading-none shrink-0 whitespace-nowrap">' + action + '</div>' +

      // 2 baris flex supaya sejajar sempurna
      '<div class="flex-1 min-w-0 flex flex-col justify-center gap-1">' +

        // Baris 1: Unit (kiri) + OTA (kanan)
        '<div class="flex justify-between items-center gap-2 min-w-0">' +
          '<span class="text-xs sm:text-sm font-bold text-white truncate leading-tight">Unit ' + unitName + '</span>' +
          '<span class="text-[10px] font-extrabold uppercase tracking-wider shrink-0 leading-none" style="color:' + color.bg + ' !important;">' + color.label + '</span>' +
        '</div>' +

        // Baris 2: Tamu (kiri) + ESTAFET (kanan)
        '<div class="flex justify-between items-center gap-2 min-w-0">' +
          '<span class="text-[11px] font-semibold text-gray-300 truncate leading-tight">' + guest + '</span>' +
          (estafet
            ? '<span class="text-[9px] font-extrabold uppercase tracking-wider shrink-0 leading-none" style="color:#FB7185 !important;">ESTAFET</span>'
            : '') +
        '</div>' +

      '</div>' +
    '</div>';
  }).join('');

  if (pageInfoEl && totalPages > 1) {
    pageInfoEl.textContent = '(Hal. ' + agendaCurrentPage + '/' + totalPages + ')';
  }

  if (totalPages > 1 && footer) {
    footer.innerHTML = buildCardPager(agendaCurrentPage, totalPages, 'agendaPage');
  }
}

window.agendaPage = function(p) {
  agendaCurrentPage = p;
  renderTodayAgenda(globalBookings);
};

function renderRecent(bookings) {
  const div = document.getElementById('recentBookings');
  const footer = document.getElementById('recentFooter');
  const keyword = document.getElementById('searchNextMonth') ? document.getElementById('searchNextMonth').value.trim() : '';

  if (footer) footer.innerHTML = '';

  if (!bookings || bookings.length === 0) {
    div.innerHTML = '<div class="flex-1 flex flex-col items-center justify-center py-8 text-center">' +
      '<div class="w-12 h-12 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center mb-3 text-slate-400">' +
        '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>' +
      '</div>' +
      '<div class="text-gray-400 font-semibold text-sm">' +
        (keyword ? 'Tidak ada OTA yang cocok dengan "' + keyword + '"' : 'Belum ada kedatangan') +
      '</div>' +
    '</div>';
    return;
  }

  const totalPages = Math.ceil(bookings.length / CARD_PER_PAGE);
  if (nextMonthCurrentPage > totalPages) nextMonthCurrentPage = totalPages;
  if (nextMonthCurrentPage < 1) nextMonthCurrentPage = 1;

  const start = (nextMonthCurrentPage - 1) * CARD_PER_PAGE;
  const sliced = bookings.slice(start, start + CARD_PER_PAGE);

  div.innerHTML = sliced.map(function (b) {
    const color = OTA_COLORS[b.source] || OTA_COLORS.manual;
    const ci = new Date(b.checkIn).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    const co = new Date(b.checkOut).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    const unitName = (b.unit && b.unit.name) || '-';
    const guestStr = b.guestName ? b.guestName : 'Tamu ' + color.label;

    return '<div class="flex items-center gap-3 px-3 rounded-2xl border border-white/10 bg-white/[0.06] backdrop-blur-md" style="height:60px; flex-shrink:0;">' +
      '<div class="w-1.5 h-8 rounded-full shrink-0" style="background:' + color.bg + '"></div>' +
      '<div class="flex-1 min-w-0">' +
        '<div class="flex justify-between items-center gap-2">' +
          '<span class="text-xs sm:text-sm font-bold text-white truncate">Unit ' + unitName + '</span>' +
          '<span class="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-white/10 text-gray-200 border border-white/10 shrink-0">' + b.status + '</span>' +
        '</div>' +
        '<div class="text-[11px] font-semibold text-gray-300 truncate">' + guestStr + ' &bull; ' + ci + ' &rarr; ' + co + '</div>' +
      '</div>' +
    '</div>';
  }).join('');

  if (totalPages > 1 && footer) {
    footer.innerHTML = buildCardPager(nextMonthCurrentPage, totalPages, 'nextMonthPage');
  }
}

window.nextMonthPage = function(p) {
  nextMonthCurrentPage = p;
  renderRecent(currentFilteredNextMonth || nextMonthData);
};

window.filterNextMonth = function() {
  const keyword = document.getElementById('searchNextMonth').value.toLowerCase().trim();

  let filtered = nextMonthData;
  if (keyword) {
    filtered = nextMonthData.filter(function(b) {
      const color = OTA_COLORS[b.source] || OTA_COLORS.manual;
      const otaLabel = (color.label || '').toLowerCase();
      const otaRaw = (b.source || '').toLowerCase();
      return otaLabel.includes(keyword) || otaRaw.includes(keyword);
    });
  }

  nextMonthCurrentPage = 1;
  currentFilteredNextMonth = filtered;
  renderRecent(filtered);
};

loadDashboard();