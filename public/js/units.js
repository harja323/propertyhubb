
if (!requireAuth()) throw new Error('Not logged in');

const user = getUser();
const isOwner = user && user.role === 'owner';
const isAdmin = user && user.role === 'admin';

document.getElementById('userName').textContent =
  (user && (user.fullName || user.email)) || '';

let allUnits = [];
let allProps = [];
let currentUnit = null;

const API_HOST = window.location.origin;

function setupOwnerSyncButton() {
  if (!isOwner) return;

  const addButton = document.querySelector('[onclick="openAddUnit()"]');

  if (addButton) {
    addButton.style.display = 'none';
  }

  const header = addButton
    ? addButton.parentElement
    : document.querySelector('h1')?.parentElement?.parentElement;

  if (!header || document.getElementById('ownerSyncAllBtn')) return;

  const button = document.createElement('button');
  button.id = 'ownerSyncAllBtn';
  button.type = 'button';
  button.className =
    'px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-sm transition flex items-center justify-center gap-2';

  button.innerHTML =
    '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">' +
    '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>' +
    '</svg><span>Sync Semua OTA</span>';

  button.addEventListener('click', syncAllOwnerOta);
  header.appendChild(button);
}

async function syncAllOwnerOta() {
  if (!isOwner) return;

  const btn = document.getElementById('ownerSyncAllBtn');
  if (!btn) return;

  const originalHTML = btn.innerHTML;

  btn.disabled = true;
  btn.innerHTML = '<span>⏳ Sedang Sync...</span>';
  btn.classList.add('opacity-60', 'cursor-not-allowed');

  try {
    const response = await apiFetch('/api/sync/owner/all', {
      method: 'POST'
    });

    const results = response.data || [];

    let successCount = 0;
    let failedCount = 0;
    let skippedCount = 0;

    const details = [];

    results.forEach(function (item) {
      const platform = item.platform || 'OTA';
      const unitName =
        item.unitName ||
        (item.unit && item.unit.name) ||
        'Unit tidak diketahui';

      if (item.error) {
        failedCount++;
        details.push(
          '❌ Unit ' + unitName + ' — ' + platform + ': ' + item.error
        );
        return;
      }

      const result = item.result || {};

      if (result.skipped) {
        skippedCount++;
        details.push(
          '⏭️ Unit ' + unitName + ' — ' + platform + ': ' +
          (result.reason || 'Sync dilewati')
        );
      } else if (result.ok === false) {
        failedCount++;
        details.push(
          '❌ Unit ' + unitName + ' — ' + platform + ': ' +
          (result.message || 'Sync gagal')
        );
      } else {
        successCount++;
        details.push(
          '✅ Unit ' + unitName + ' — ' + platform +
          ': ' + (result.inserted || 0) + ' booking baru'
        );
      }
    });

    await loadData();

    let summary =
      'Sync selesai. Berhasil: ' + successCount +
      ' | Gagal: ' + failedCount +
      ' | Dilewati: ' + skippedCount;

    if (results.length === 0) {
      summary = 'Tidak ada sumber iCal aktif untuk disinkronkan.';
    }

    showToast(summary, failedCount > 0 ? 'error' : 'success');

    if (details.length > 0) {
      console.log('Detail hasil Sync Semua OTA:\n' + details.join('\n'));
    }

  } catch (err) {
    console.error('Owner Sync Error:', err);
    showToast('Sync Semua OTA gagal: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
    btn.classList.remove('opacity-60', 'cursor-not-allowed');
  }
}

async function loadData() {
  try {
    console.log('Memuat data unit...');

    const unitsRes = await apiFetch('/api/units');
    const propsRes = await apiFetch('/api/properties');

    allUnits = unitsRes.data || [];
    allProps = propsRes.data || [];

    renderTable();

    const propSelect = document.getElementById('unitPropId');

    if (propSelect) {
      propSelect.innerHTML = '<option value="">Pilih Properti</option>';

      allProps.forEach(function (p) {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.name;
        propSelect.appendChild(opt);
      });
    }

  } catch (err) {
    console.error('Error loadData:', err);

    document.getElementById('unitTableBody').innerHTML =
      '<tr><td colspan="4" class="text-center py-8 text-red-500 font-semibold">Gagal memuat data. Cek koneksi atau login ulang.</td></tr>';
  }
}

function renderTable() {
  const tbody = document.getElementById('unitTableBody');

  if (allUnits.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="4" class="text-center py-8 text-gray-400 font-semibold">Belum ada unit.</td></tr>';
    return;
  }

  tbody.innerHTML = allUnits.map(function (u) {
    const ota = u.otaSources || [];

    const hasAirbnb = ota.find(function (o) {
      return o.platform === 'airbnb';
    });

    const hasBooking = ota.find(function (o) {
      return o.platform === 'booking';
    });

    const hasAgoda = ota.find(function (o) {
      return o.platform === 'agoda';
    });

    const hasTrip = ota.find(function (o) {
      return o.platform === 'trip';
    });

    const dot = function (active, color) {
      return '<span class="inline-block w-3 h-3 rounded-full mr-1 ' +
        (active ? '' : 'opacity-20') +
        '" style="background:' + color + '"></span>';
    };

    let actionButtons = '';

    if (isAdmin) {
      actionButtons =
        '<button onclick="openModal(' + u.id + ')" class="px-2 py-1.5 sm:px-3 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 text-xs font-bold rounded-lg transition flex items-center gap-1" title="Atur iCal">' +
        '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>' +
        '<span class="hidden sm:inline">iCal</span></button>';

      actionButtons +=
        '<button onclick="openEditUnit(' + u.id + ')" class="px-2 py-1.5 sm:px-3 bg-gray-500/10 text-gray-300 hover:bg-gray-500/20 text-xs font-bold rounded-lg transition flex items-center gap-1" title="Edit Unit">' +
        '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>' +
        '<span class="hidden sm:inline">Edit</span></button>' +

        '<button onclick="deleteUnit(' + u.id + ')" class="px-2 py-1.5 sm:px-3 bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-bold rounded-lg transition flex items-center gap-1" title="Hapus Unit">' +
        '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>' +
        '<span class="hidden sm:inline">Hapus</span></button>';
    }

    return '<tr class="hover:bg-gray-50 transition">' +
      '<td class="px-6 py-4 font-extrabold text-gray-900">Unit ' + u.name + '</td>' +
      '<td class="px-6 py-4 text-sm font-semibold text-gray-600">' + u.type + '</td>' +
      '<td class="px-6 py-4"><div class="flex gap-1">' +
      dot(hasAirbnb, '#FF5A5F') +
      dot(hasBooking, '#003580') +
      dot(hasAgoda, '#5B2C87') +
      dot(hasTrip, '#287DFA') +
      '</div></td>' +
      '<td class="px-4 sm:px-6 py-4 text-right">' +
      '<div class="flex justify-end gap-1.5 sm:gap-2">' +
      actionButtons +
      '</div></td></tr>';

  }).join('');
}

window.deleteUnit = async function (id) {
  if (!isAdmin) return;

  try {
    await apiFetch('/api/units/' + id, {
      method: 'DELETE'
    });

    loadData();

  } catch (err) {
    showToast('Gagal hapus unit: ' + err.message, 'error');
  }
};

window.openAddUnit = function () {
  if (!isAdmin) return;

  document.getElementById('formAddUnit').reset();
  document.getElementById('editUnitId').value = '';
  document.getElementById('unitModalTitle').textContent = 'Tambah Unit Baru';
  document.getElementById('modalAddUnit').classList.remove('hidden');
  document.getElementById('modalAddUnit').classList.add('flex');
};

window.openEditUnit = function (id) {
  if (!isAdmin) return;

  const u = allUnits.find(function (x) {
    return x.id === id;
  });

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

  if (!isAdmin) return;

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
      await apiFetch('/api/units/' + editId, {
        method: 'PATCH',
        body: JSON.stringify(body)
      });
    } else {
      await apiFetch('/api/units', {
        method: 'POST',
        body: JSON.stringify(body)
      });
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
  if (!isAdmin) return;

  const u = allUnits.find(function (x) {
    return x.id === unitId;
  });

  if (!u) return;

  currentUnit = u;

  document.getElementById('icalUnitId').value = unitId;
  document.getElementById('modalTitle').textContent =
    'Atur iCal — Unit ' + u.name;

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

  if (!input || !input.value) {
    return showToast('URL belum tersedia.', 'error');
  }

  input.select();
  document.execCommand('copy');
  showToast('URL Export berhasil dicopy!', 'success');
};

window.syncOta = async function (platform, btnEl) {
  if (isOwner) {
    showToast('Gunakan tombol Sync Semua OTA untuk sinkronisasi.', 'error');
    return;
  }

  if (!isAdmin) return;
  if (!currentUnit) return;

  const otaSource = (currentUnit.otaSources || []).find(function (o) {
    return o.platform === platform;
  });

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
    const res = await apiFetch('/api/sync/ota/' + otaSource.id, {
      method: 'POST'
    });

    const data = res.data;

    if (data.skipped === true || data.reason) {
      showToast(
        platform + ' sync di-skip: ' +
        (data.reason || 'tidak bisa sync'),
        'error'
      );
    } else {
      showToast(
        platform + ' sync berhasil!\n' +
        'Event dibaca: ' + data.total +
        ' | Baru: ' + data.inserted +
        ' | Skip: ' + data.skipped,
        'success'
      );
    }

    await loadData();

    const unitIdNow = Number(
      document.getElementById('icalUnitId').value
    );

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

  if (!isAdmin) {
    showToast('Hanya Admin yang dapat mengatur URL iCal.', 'error');
    return;
  }

  const unitId = document.getElementById('icalUnitId').value;
  const u = allUnits.find(function (x) {
    return x.id === Number(unitId);
  });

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
  const syncedInfo = [];

  try {
    for (const p of platforms) {
      const existing = (u.otaSources || []).find(function (o) {
        return o.platform === p.name;
      });

      if (p.url && !existing) {
        const res = await apiFetch(
          '/api/units/' + unitId + '/ota-sources',
          {
            method: 'POST',
            body: JSON.stringify({
              platform: p.name,
              importUrl: p.url
            })
          }
        );

        savedCount++;

        if (res.data && res.data.syncResult) {
          syncedInfo.push(
            p.name + ': ' + res.data.syncResult.inserted + ' booking baru'
          );
        }

      } else if (p.url && existing && existing.importUrl !== p.url) {
        const res = await apiFetch(
          '/api/units/' + unitId + '/ota-sources/' + existing.id,
          {
            method: 'PATCH',
            body: JSON.stringify({
              importUrl: p.url
            })
          }
        );

        savedCount++;

        if (res.data && res.data.syncResult) {
          syncedInfo.push(
            p.name + ': ' + res.data.syncResult.inserted + ' booking baru'
          );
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

document.addEventListener('DOMContentLoaded', function () {
  setupOwnerSyncButton();
  loadData();
});
