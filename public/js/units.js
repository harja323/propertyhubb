if (!requireAuth()) throw new Error('Not logged in');
const user = getUser();
document.getElementById('userName').textContent = (user && (user.fullName || user.email)) || '';

let allUnits = [];
let allProps = [];
let currentUnit = null;
const API_HOST = window.location.origin;

async function loadData() {
  try {
    console.log("Memuat data unit...");
    const unitsRes = await apiFetch('/api/units');
    const propsRes = await apiFetch('/api/properties');
    allUnits = unitsRes.data || [];
    allProps = propsRes.data || [];
    renderTable();

    const propSelect = document.getElementById('unitPropId');
    propSelect.innerHTML = '<option value="">Pilih Properti</option>';
    allProps.forEach(function (p) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      propSelect.appendChild(opt);
    });
  } catch (err) {
    console.error('Error loadData:', err);
    document.getElementById('unitTableBody').innerHTML = '<tr><td colspan="4" class="text-center py-8 text-red-500 font-semibold">Gagal memuat data. Cek koneksi atau login ulang.</td></tr>';
  }
}

function renderTable() {
  const tbody = document.getElementById('unitTableBody');
  if (allUnits.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="text-center py-8 text-gray-400 font-semibold">Belum ada unit. Silakan tambah unit baru.</td></tr>';
    return;
  }

  tbody.innerHTML = allUnits.map(function (u) {
    const ota = u.otaSources || [];
    const hasAirbnb = ota.find(function (o) { return o.platform === 'airbnb'; });
    const hasBooking = ota.find(function (o) { return o.platform === 'booking'; });
    const hasAgoda = ota.find(function (o) { return o.platform === 'agoda'; });
    const hasTrip = ota.find(function (o) { return o.platform === 'trip'; });

    const dot = function (active, color) {
      return '<span class="inline-block w-3 h-3 rounded-full mr-1 ' + (active ? '' : 'opacity-20') + '" style="background:' + color + '"></span>';
    };

    // Harga (Rp...) Dihapus dari baris tabel
    return '<tr class="hover:bg-gray-50 transition">' +
      '<td class="px-6 py-4 font-extrabold text-gray-900">Unit ' + u.name + '</td>' +
      '<td class="px-6 py-4 text-sm font-semibold text-gray-600">' + u.type + '</td>' +
      '<td class="px-6 py-4"><div class="flex gap-1">' +
        dot(hasAirbnb, '#FF5A5F') + dot(hasBooking, '#003580') + dot(hasAgoda, '#5B2C87') + dot(hasTrip, '#287DFA') +
      '</div></td>' +
      '<td class="px-4 sm:px-6 py-4 text-right">' +
        '<div class="flex justify-end gap-1.5 sm:gap-2">' +
          '<button onclick="openModal(' + u.id + ')" class="px-2 py-1.5 sm:px-3 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 text-xs font-bold rounded-lg transition flex items-center gap-1" title="Atur iCal">' +
            '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>' +
            '<span class="hidden sm:inline">iCal</span>' +
          '</button>' +
          '<button onclick="openEditUnit(' + u.id + ')" class="px-2 py-1.5 sm:px-3 bg-gray-500/10 text-gray-300 hover:bg-gray-500/20 text-xs font-bold rounded-lg transition flex items-center gap-1" title="Edit Unit">' +
            '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>' +
            '<span class="hidden sm:inline">Edit</span>' +
          '</button>' +
          '<button onclick="deleteUnit(' + u.id + ')" class="px-2 py-1.5 sm:px-3 bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-bold rounded-lg transition flex items-center gap-1" title="Hapus Unit">' +
            '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>' +
            '<span class="hidden sm:inline">Hapus</span>' +
          '</button>' +
        '</div>' +
      '</td>' +
    '</tr>';
  }).join('');
}

window.deleteUnit = async function(id) {
  // Menggunakan custom confirm nanti, sementara bypass
  try {
    await apiFetch('/api/units/' + id, { method: 'DELETE' });
    loadData();
  } catch (err) {
    showToast('Gagal hapus unit: ' + err.message, 'error');
  }
};

window.openAddUnit = function () {
  document.getElementById('formAddUnit').reset();
  document.getElementById('editUnitId').value = '';
  document.getElementById('unitModalTitle').textContent = 'Tambah Unit Baru';
  document.getElementById('modalAddUnit').classList.remove('hidden');
  document.getElementById('modalAddUnit').classList.add('flex');
};

window.openEditUnit = function (id) {
  const u = allUnits.find(function (x) { return x.id === id; });
  if (!u) return;
  document.getElementById('formAddUnit').reset();
  document.getElementById('editUnitId').value = u.id;
  document.getElementById('unitPropId').value = u.propertyId;
  document.getElementById('unitName').value = u.name;
  document.getElementById('unitType').value = u.type;
  document.getElementById('unitRoomCount').value = u.roomCount;
    document.getElementById('unitModalTitle').textContent = 'Edit Unit ' + u.name;
  document.getElementById('modalAddUnit').classList.remove('hidden');
  document.getElementById('modalAddUnit').classList.add('flex');
};

window.closeAddUnit = function () {
  document.getElementById('modalAddUnit').classList.add('hidden');
  document.getElementById('modalAddUnit').classList.remove('flex');
};

document.getElementById('formAddUnit').addEventListener('submit', async function (e) {
  e.preventDefault();
  const btn = this.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  const editId = document.getElementById('editUnitId').value;
  const body = {
    propertyId: Number(document.getElementById('unitPropId').value),
    name: document.getElementById('unitName').value,
    type: document.getElementById('unitType').value,
    roomCount: Number(document.getElementById('unitRoomCount').value),
    basePrice: 0
  };

  try {
    if (editId) {
      await apiFetch('/api/units/' + editId, { method: 'PATCH', body: JSON.stringify(body) });
    } else {
      await apiFetch('/api/units', { method: 'POST', body: JSON.stringify(body) });
    }
    closeAddUnit();
    loadData();
  } catch (err) {
    showToast('Gagal simpan: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Simpan';
  }
});

window.openModal = function (unitId) {
  const u = allUnits.find(function (x) { return x.id === unitId; });
  if (!u) return;
  currentUnit = u;
  document.getElementById('icalUnitId').value = unitId;
  document.getElementById('modalTitle').textContent = 'Atur iCal — Unit ' + u.name;

  const ota = u.otaSources || [];
  const platforms = ['Airbnb', 'Booking', 'Agoda', 'Trip'];

  platforms.forEach(function (p) {
    const urlEl = document.getElementById('url' + p);
    const expEl = document.getElementById('export' + p);
    const statusEl = document.getElementById('status' + p);
    if (urlEl) urlEl.value = '';
    if (expEl) expEl.value = '';
    if (statusEl) statusEl.textContent = '';
  });

  ota.forEach(function (o) {
    const exportUrl = API_HOST + '/ical/' + o.exportToken + '.ics';
    const key = o.platform.charAt(0).toUpperCase() + o.platform.slice(1);
    const urlEl = document.getElementById('url' + key);
    const expEl = document.getElementById('export' + key);
    const statusEl = document.getElementById('status' + key);
    if (urlEl) urlEl.value = o.importUrl || '';
    if (expEl) expEl.value = exportUrl;
    if (statusEl) {
      if (o.lastSyncStatus === 'ok') {
        statusEl.textContent = '✅ OK';
        statusEl.className = 'text-xs text-green-600 font-bold';
      } else if (o.lastSyncStatus === 'failed') {
        statusEl.textContent = '⚠️ Gagal';
        statusEl.className = 'text-xs text-red-600 font-bold';
      } else {
        statusEl.textContent = '— Belum sync';
        statusEl.className = 'text-xs text-gray-500 font-bold';
      }
    }
  });

  document.getElementById('modalIcal').classList.remove('hidden');
  document.getElementById('modalIcal').classList.add('flex');
};

window.closeModal = function () {
  document.getElementById('modalIcal').classList.add('hidden');
  document.getElementById('modalIcal').classList.remove('flex');
  currentUnit = null;
};

window.copyToClipboard = function (inputId) {
  const input = document.getElementById(inputId);
  if (!input || !input.value) return showToast('URL belum tersedia.', 'error');
  input.select();
  document.execCommand('copy');
  showToast('URL Export berhasil dicopy!', 'success');
};

window.syncOta = async function (platform, btnEl) {
  if (!currentUnit) return;

  const otaSource = (currentUnit.otaSources || []).find(function (o) { return o.platform === platform; });
  if (!otaSource) {
    showToast('URL ' + platform + ' belum disimpan. Klik Simpan dulu.', 'error');
    return;
  }

  if (!otaSource.importUrl) {
    showToast('URL Import ' + platform + ' kosong. Isi URL dulu.', 'error');
    return;
  }

  const originalText = btnEl.textContent;
  btnEl.disabled = true;
  btnEl.textContent = '⏳ Sync...';

  try {
    const res = await apiFetch('/api/sync/ota/' + otaSource.id, { method: 'POST' });
    const data = res.data;

    if (data.skipped === true || data.reason) {
      showToast(platform + ' sync di-skip: ' + (data.reason || 'tidak bisa sync'), 'error');
    } else {
      showToast(platform + ' sync berhasil!\n' +
            'Event dibaca: ' + data.total + ' | Baru: ' + data.inserted + ' | Skip: ' + data.skipped, 'success');
    }

    await loadData();
    const unitIdNow = Number(document.getElementById('icalUnitId').value);
    if (unitIdNow) openModal(unitIdNow);

  } catch (err) {
    showToast('Sync ' + platform + ' gagal: ' + err.message, 'error');
  } finally {
    btnEl.disabled = false;
    btnEl.textContent = originalText;
  }
};

document.getElementById('formIcal').addEventListener('submit', async function (e) {
  e.preventDefault();
  const unitId = document.getElementById('icalUnitId').value;
  const u = allUnits.find(function (x) { return x.id === Number(unitId); });
  if (!u) return;

  const btn = this.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Menyimpan & Sync...';

  const platforms = [
    { name: 'airbnb', url: document.getElementById('urlAirbnb').value },
    { name: 'booking', url: document.getElementById('urlBooking').value },
    { name: 'agoda', url: document.getElementById('urlAgoda').value },
    { name: 'trip', url: document.getElementById('urlTrip').value }
  ];

  let savedCount = 0;
  let syncedInfo = [];

  try {
    for (const p of platforms) {
      const existing = (u.otaSources || []).find(function (o) { return o.platform === p.name; });
      if (p.url && !existing) {
        const res = await apiFetch('/api/units/' + unitId + '/ota-sources', { method: 'POST', body: JSON.stringify({ platform: p.name, importUrl: p.url }) });
        savedCount++;
        if (res.data && res.data.syncResult) {
          syncedInfo.push(p.name + ': ' + res.data.syncResult.inserted + ' booking baru');
        }
      } else if (p.url && existing && existing.importUrl !== p.url) {
        const res = await apiFetch('/api/units/' + unitId + '/ota-sources/' + existing.id, { method: 'PATCH', body: JSON.stringify({ importUrl: p.url }) });
        savedCount++;
        if (res.data && res.data.syncResult) {
          syncedInfo.push(p.name + ': ' + res.data.syncResult.inserted + ' booking baru');
        }
      }
    }

    let msg = 'Pengaturan disimpan.';
    if (savedCount > 0) {
      msg += ' Auto-sync berjalan.';
    }
    showToast(msg, 'success');

    closeModal();
    await loadData();
  } catch (err) {
    showToast('Gagal simpan: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Simpan Perubahan';
  }
});

// Mulai load data saat halaman dibuka
document.addEventListener('DOMContentLoaded', loadData);