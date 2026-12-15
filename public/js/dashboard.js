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

const now = new Date();
const todayStr = getLocalDateStr(now); // Pakai WIB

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

Chart.defaults.font.family = "'Plus Jakarta Sans', sans-serif";
Chart.defaults.color = '#64748B';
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

    // --- LOGIKA HITUNG KAMAR TERSEDIA HARI INI ---
    try {
      const unitsRes = await apiFetch('/api/units');
      const allUnits = unitsRes.data || [];
      
      let allBlocks = [];
      try {
        const blocksRes = await apiFetch('/api/bookings/block');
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
    // --- SELESAI LOGIKA KAMAR TERSEDIA ---

    // --- LOGIKA HITUNG UPCOMING GUEST (DISAMAKAN DENGAN HALAMAN UPCOMING) ---
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = getLocalDateStr(tomorrow);

    const upcomingCount = globalBookings.filter(function(b) {
      const bStart = getLocalDateStr(b.checkIn);
      return bStart >= tomorrowStr && b.status !== 'cancelled';
    }).length;
    
    document.getElementById('statUpcoming').textContent = upcomingCount;
    // -------------------------------------------------------------------------

    // LOGIKA UNTUK DAFTAR "KEDATANGAN BULAN DEPAN" DI BAWAH (TETAP SAMA)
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
    renderRecent(nextMonthData);

  } catch (err) {
    console.error("Dashboard Error:", err);
  }
}

function renderDonut(bySource) {
  const labels = [], data = [], colors = [];
  let realTotal = 0;

  Object.keys(OTA_COLORS).forEach(function (key) {
    if (bySource[key]) {
      labels.push(OTA_COLORS[key].label);
      data.push(bySource[key]);
      colors.push(OTA_COLORS[key].bg);
      realTotal += bySource[key];
    }
  });

  if (data.length === 0) {
    labels.push('Belum ada');
    data.push(1);
    colors.push('#374151');
  }

  // Cari OTA dengan booking terbanyak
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

      const centerLabel = topLabel; // dinamis (Airbnb / Booking.com / Trip.com)
      let fontSize = Math.round(minDim * 0.095);

      // Lebar maksimal aman = diameter lubang donut (cutout 78%)
      const holeWidth = minDim * 0.70;

      // Kalau teks lebih lebar dari lubang (misal layar HP sempit), kecilkan dikit sampai muat
      ctx.font = "bold " + fontSize + "px 'Plus Jakarta Sans', sans-serif";
      while (ctx.measureText(centerLabel).width > holeWidth && fontSize > 10) {
        fontSize--;
        ctx.font = "bold " + fontSize + "px 'Plus Jakarta Sans', sans-serif";
      }

      const subFont = Math.max(9, Math.round(fontSize * 0.58));
      const gap = Math.round(fontSize * 0.25);

      // Posisi vertikal proporsional biar rapi di semua ukuran layar
      const totalBlockHeight = fontSize + gap + subFont;
      const mainY = height / 2 - totalBlockHeight / 2 + fontSize / 2;
      const subY  = mainY + fontSize / 2 + gap + subFont / 2;

      // Nama OTA
      ctx.font = "bold " + fontSize + "px 'Plus Jakarta Sans', sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      ctx.fillStyle = "#F8FAFC";
      ctx.shadowColor = "rgba(15, 23, 42, 0.9)";
      ctx.shadowBlur = 6;
      ctx.fillText(centerLabel, width / 2, mainY);
      ctx.shadowBlur = 0;

      // Persentase
      const topPct = Math.round((topCount / realTotal) * 100);
      ctx.font = "600 " + subFont + "px 'Plus Jakarta Sans', sans-serif";
      ctx.fillStyle = "#94A3B8";
      ctx.fillText(topPct + "% (" + topCount + ")", width / 2, subY);

      ctx.save();
    }
  };

  chartOta = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{ data: data, backgroundColor: colors, borderWidth: 0, hoverOffset: 5 }]
    },
    options: {
      cutout: '78%',
      maintainAspectRatio: false,
      plugins: { legend: { display: false } }
    },
    plugins: [centerText]
  });

  // Legend bawah: nama + jumlah + persentase
  document.getElementById('otaLegend').innerHTML = labels.map(function (l, i) {
    const isDummy = l === 'Belum ada';
    const displayValue = isDummy ? 0 : data[i];
    const pct = (!isDummy && realTotal > 0) ? Math.round((displayValue / realTotal) * 100) : 0;

    return '<div class="flex items-center justify-between">' +
      '<div class="flex items-center gap-3">' +
        '<div class="w-3 h-3 rounded-full" style="background:' + colors[i] + '"></div>' +
        '<span class="text-sm font-semibold text-gray-400">' + l + '</span>' +
      '</div>' +
      '<div class="flex items-center gap-1.5">' +
        '<span class="text-sm font-bold text-white">' + displayValue + '</span>' +
        '<span class="text-xs font-semibold text-slate-500">(' + pct + '%)</span>' +
      '</div>' +
    '</div>';
  }).join('');
}

function renderTrend(trend30) {
  const labels = trend30.map(function (t) { return t.date.slice(8); });
  const data = trend30.map(function (t) { return t.count; });
  const ctx = document.getElementById('trendChart').getContext('2d');
  
  let gradient = ctx.createLinearGradient(0, 0, 0, 400);
  gradient.addColorStop(0, 'rgba(99, 102, 241, 0.3)');
  gradient.addColorStop(1, 'rgba(99, 102, 241, 0)');

  if (chartTrend) chartTrend.destroy();
  chartTrend = new Chart(ctx, {
    type: 'line',
    data: { labels: labels, datasets: [{ label: 'Kamar Terisi', data: data, borderColor: '#6366F1', backgroundColor: gradient, fill: true, tension: 0.4, stepped: false, pointRadius: 0, borderWidth: 2 }] },
    options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } }, x: { grid: { display: false } } } }
  });
}

function renderTodayAgenda(bookings) {
  const div = document.getElementById('todayAgenda');
  const todayEvents = bookings.filter(function (b) {
    const ci = getLocalDateStr(b.checkIn);
    const co = getLocalDateStr(b.checkOut);
    return (ci === todayStr || co === todayStr) && b.status !== 'cancelled';
  });

  if (todayEvents.length === 0) {
    div.innerHTML = '<div class="text-center py-6 text-gray-500 font-semibold text-sm">Tidak ada jadwal hari ini</div>';
    return;
  }

  div.innerHTML = todayEvents.map(function (b) {
    const color = OTA_COLORS[b.source] || OTA_COLORS.manual;
    const unitName = (b.unit && b.unit.name) || '-';
    const guest = b.guestName || 'Tamu ' + color.label;
    const isCheckIn = getLocalDateStr(b.checkIn) === todayStr;
    const action = isCheckIn ? 'Check-in' : 'Check-out';
    const actionColor = isCheckIn ? 'text-green-400 bg-green-500/10' : 'text-red-400 bg-red-500/10';

    return '<div class="flex items-center gap-4 p-3 rounded-2xl border border-white/5 bg-[#0F172A] mb-2">' +
      '<div class="w-10 h-10 rounded-xl flex items-center justify-center ' + actionColor + ' font-bold text-xs">' + action + '</div>' +
      '<div class="flex-1">' +
        '<div class="flex justify-between items-center mb-1">' +
          '<span class="text-sm font-bold text-white">Unit ' + unitName + '</span>' +
          '<span class="text-[10px] font-extrabold uppercase tracking-wider" style="color:' + color.bg + '">' + color.label + '</span>' +
        '</div>' +
        '<div class="text-xs font-semibold text-gray-400">' + guest + '</div>' +
      '</div>' +
    '</div>';
  }).join('');
}

function renderRecent(bookings) {
  const div = document.getElementById('recentBookings');
  if (bookings.length === 0) { div.innerHTML = '<p class="text-gray-500 text-sm text-center py-4 font-semibold">Belum ada kedatangan</p>'; return; }
  
  div.innerHTML = bookings.map(function (b) {
    const color = OTA_COLORS[b.source] || OTA_COLORS.manual;
    const ci = new Date(b.checkIn).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    const co = new Date(b.checkOut).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    const unitName = (b.unit && b.unit.name) || '-';
    const guestStr = b.guestName ? b.guestName : 'Tamu OTA';

    return '<div class="flex items-center gap-4 p-3 rounded-2xl border border-white/5 bg-[#0F172A] mb-2">' +
      '<div class="w-1.5 h-10 rounded-full" style="background:' + color.bg + '"></div>' +
      '<div class="flex-1">' +
        '<div class="flex justify-between items-center mb-1">' +
          '<span class="text-sm font-bold text-white">Unit ' + unitName + '</span>' +
          '<span class="text-[10px] font-extrabold uppercase px-2 py-1 rounded bg-white/5 text-gray-300">' + b.status + '</span>' +
        '</div>' +
        '<div class="text-xs font-semibold text-gray-400">' + guestStr + ' &bull; ' + ci + ' &rarr; ' + co + '</div>' +
      '</div>' +
    '</div>';
  }).join('');
}

function formatDateFull(dateStr) {
  if (!dateStr) return '-';
  const dt = new Date(dateStr);
  return dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

window.closeStatModal = function() {
  const modal = document.getElementById('modalStat');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
};

window.openStatModal = function(type) {
  const modal = document.getElementById('modalStat');
  const titleEl = document.getElementById('statModalTitle');
  const listEl = document.getElementById('statModalList');

  let filtered = [];
  let title = '';

  if (type === 'checkin') {
    title = 'Tamu Check-in Hari Ini';
    filtered = globalBookings.filter(b => getLocalDateStr(b.checkIn) === todayStr && b.status !== 'cancelled');
  } else if (type === 'checkout') {
    title = 'Tamu Check-out Hari Ini';
    filtered = globalBookings.filter(b => getLocalDateStr(b.checkOut) === todayStr && b.status !== 'cancelled');
  } else if (type === 'inhouse') {
    title = 'Tamu Stay (In-House)';
    filtered = globalBookings.filter(b => getLocalDateStr(b.checkIn) < todayStr && getLocalDateStr(b.checkOut) > todayStr && b.status !== 'cancelled');
  } else if (type === 'total') {
    title = 'Total Booking Bulan Ini';
    const currentMonth = todayStr.slice(0, 7);
    filtered = globalBookings.filter(b => getLocalDateStr(b.checkIn).slice(0,7) === currentMonth && b.status !== 'cancelled');
  }

  titleEl.textContent = title;

  if (filtered.length === 0) {
    listEl.innerHTML = '<div class="text-center py-8 text-gray-500 font-semibold">Tidak ada data untuk kategori ini.</div>';
  } else {
    listEl.innerHTML = filtered.map(function(b) {
      const color = OTA_COLORS[b.source] || OTA_COLORS.manual;
      const unitName = (b.unit && b.unit.name) || '-';
      const guest = b.guestName || 'Tamu ' + color.label;
      
      const ci = getLocalDateStr(b.checkIn);
      const co = getLocalDateStr(b.checkOut);
      
      const nights = Math.round((new Date(co) - new Date(ci)) / (1000 * 60 * 60 * 24));

      return '<div class="glass-card rounded-2xl p-4 mb-3 relative overflow-hidden">' +
        '<div class="absolute left-0 top-0 bottom-0 w-1.5" style="background:' + color.bg + '"></div>' +
        
        '<div class="flex justify-between items-start mb-2 ml-2">' +
          '<div class="flex items-center gap-2">' +
            '<svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>' +
            '<div class="font-extrabold text-white text-lg">Unit ' + unitName + '</div>' +
          '</div>' +
          '<div class="text-[10px] font-extrabold uppercase tracking-wider px-2 py-1 rounded-md" style="background:' + color.bg + '20; color:' + color.bg + '">' + color.label + '</div>' +
        '</div>' +

        '<div class="text-sm font-semibold text-gray-300 ml-2 mb-3 flex items-center gap-2">' +
          '<svg class="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>' +
          guest +
        '</div>' +

        '<div class="flex items-center justify-between bg-[#0F172A] p-3 rounded-xl border border-white/5 ml-2">' +
          '<div class="flex flex-col">' +
            '<span class="text-[10px] font-bold text-gray-500 uppercase">Check-in</span>' +
            '<span class="text-xs font-extrabold text-white">' + formatDateFull(ci) + '</span>' +
          '</div>' +
          '<div class="flex flex-col items-center px-2">' +
            '<span class="text-[10px] font-bold text-gray-400 uppercase">' + nights + ' Malam</span>' +
            '<svg class="w-4 h-4 text-gray-600 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 8l4 4m0 0l-4 4m4-4H3"></path></svg>' +
          '</div>' +
          '<div class="flex flex-col text-right">' +
            '<span class="text-[10px] font-bold text-gray-500 uppercase">Check-out</span>' +
            '<span class="text-xs font-extrabold text-white">' + formatDateFull(co) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  modal.classList.remove('hidden');
  modal.classList.add('flex');
};

loadDashboard();

window.filterNextMonth = function() {
  const keyword = document.getElementById('searchNextMonth').value.toLowerCase();
  const filtered = nextMonthData.filter(function(b) {
    const guest = (b.guestName || '').toLowerCase();
    const unit = (b.unit && b.unit.name || '').toLowerCase();
    const source = (b.source || '').toLowerCase();
    return guest.includes(keyword) || unit.includes(keyword) || source.includes(keyword);
  });
  renderRecent(filtered);
};