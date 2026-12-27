
if (!requireAuth()) throw new Error('Not logged in');

const currentUser = getUser();

if (!currentUser || currentUser.role !== 'admin') {
  showToast('Akses ditolak. Hanya admin yang bisa mengakses halaman ini.', 'error');

  setTimeout(function () {
    window.location.href = '/units';
  }, 1200);

  throw new Error('Access denied: Admin only');
}

const API_HOST = window.location.origin;

let currentUnit = null;

// Parse URL: ?unitId=X (wajib)
const urlParams = new URLSearchParams(window.location.search);
const unitIdParam = urlParams.get('unitId');
const icalUnitIdVal = Number(unitIdParam);

// Validasi Unit ID
if (
  !unitIdParam ||
  !Number.isInteger(icalUnitIdVal) ||
  icalUnitIdVal < 1
) {
  showToast('Unit ID tidak valid.', 'error');

  setTimeout(function () {
    window.location.href = '/units';
  }, 1200);

  throw new Error('Invalid Unit ID');
}

document.getElementById('icalUnitId').value = icalUnitIdVal;

// =====================================================
// LOADING STATE
// =====================================================
function setFormLoading(isLoading) {
  const form = document.getElementById('formIcal');

  const btnSubmit = form
    ? form.querySelector('button[type="submit"]')
    : null;

  const btnCancel = form
    ? form.querySelector('a.btn-ghost')
    : null;

  if (!form) return;

  if (isLoading) {
    form.style.opacity = '0.5';
    form.style.pointerEvents = 'none';

    if (btnSubmit) btnSubmit.disabled = true;
    if (btnCancel) btnCancel.style.pointerEvents = 'none';

  } else {
    form.style.opacity = '1';
    form.style.pointerEvents = '';

    if (btnSubmit) btnSubmit.disabled = false;
    if (btnCancel) btnCancel.style.pointerEvents = '';
  }
}

// =====================================================
// LOAD UNIT
// =====================================================
async function loadUnit() {
  setFormLoading(true);

  try {
    const res = await apiFetch('/api/units');
    const units = res.data || [];

    const u = units.find(function (x) {
      return Number(x.id) === icalUnitIdVal;
    });

    if (!u) {
      showToast('Unit tidak ditemukan.', 'error');

      setTimeout(function () {
        window.location.href = '/units';
      }, 1200);

      return;
    }

    currentUnit = u;

    document.getElementById('pageTitle').textContent =
      'Atur iCal — Unit ' + u.name;

    document.title = 'Atur iCal - Unit ' + u.name;

    const ota = u.otaSources || [];

    const platforms = [
      'Airbnb',
      'Booking',
      'Agoda',
      'Trip'
    ];

    // Reset semua field
    platforms.forEach(function (p) {
      const urlEl = document.getElementById('url' + p);
      const expEl = document.getElementById('export' + p);
      const statusEl = document.getElementById('status' + p);

      if (urlEl) urlEl.value = '';
      if (expEl) expEl.value = '';

      if (statusEl) {
        statusEl.textContent = '';
        statusEl.style.color = '#64748B';
      }
    });

    // Isi data OTA
    ota.forEach(function (o) {
      const exportUrl =
        API_HOST + '/ical/' + o.exportToken + '.ics';

      const key =
        o.platform.charAt(0).toUpperCase() +
        o.platform.slice(1);

      const urlEl = document.getElementById('url' + key);
      const expEl = document.getElementById('export' + key);
      const statusEl = document.getElementById('status' + key);

      if (urlEl) {
        urlEl.value = o.importUrl || '';
      }

      if (expEl) {
        expEl.value = exportUrl;
      }

      if (statusEl) {
        if (o.lastSyncStatus === 'ok') {
          statusEl.textContent = '✅ OK';
          statusEl.style.color = '#22c55e';

        } else if (o.lastSyncStatus === 'failed') {
          statusEl.textContent = '⚠️ Gagal';
          statusEl.style.color = '#ef4444';

        } else {
          statusEl.textContent = '— Belum sync';
          statusEl.style.color = '#64748B';
        }
      }
    });

  } catch (err) {
    showToast('Gagal memuat data: ' + err.message, 'error');

    setTimeout(function () {
      window.location.href = '/units';
    }, 1200);

  } finally {
    setFormLoading(false);
  }
}

// =====================================================
// COPY TO CLIPBOARD
// =====================================================
window.copyToClipboard = async function (inputId) {
  const input = document.getElementById(inputId);

  if (!input || !input.value) {
    showToast('URL belum tersedia.', 'error');
    return;
  }

  const text = input.value;

  try {
    // Gunakan Clipboard API jika tersedia
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);

    } else {
      // Fallback untuk browser yang tidak mendukung Clipboard API
      input.focus();
      input.select();

      const copied = document.execCommand('copy');

      if (!copied) {
        throw new Error('Copy tidak berhasil.');
      }

      input.setSelectionRange(0, 0);
    }

    showToast('URL Export berhasil dicopy!', 'success');

  } catch (err) {
    console.error('Gagal copy URL:', err);

    showToast('Gagal copy URL. Silakan copy secara manual.', 'error');
  }
};

// =====================================================
// SYNC OTA
// =====================================================
window.syncOta = async function (platform, btnEl) {
  if (!currentUser || currentUser.role !== 'admin') {
    showToast('Hanya Admin yang dapat melakukan Sync OTA.', 'error');
    return;
  }

  if (!currentUnit) return;

  const otaSource = (currentUnit.otaSources || []).find(
    function (o) {
      return o.platform === platform;
    }
  );

  if (!otaSource) {
    showToast(
      'URL ' + platform + ' belum disimpan. Klik Simpan dulu.',
      'error'
    );
    return;
  }

  if (!otaSource.importUrl) {
    showToast(
      'URL Import ' + platform + ' kosong. Isi URL dulu.',
      'error'
    );
    return;
  }

  if (!btnEl || btnEl.disabled) return;

  const originalText = btnEl.textContent;

  btnEl.disabled = true;
  btnEl.textContent = '⏳ Sync...';

  try {
    const res = await apiFetch(
      '/api/sync/ota/' + otaSource.id,
      { method: 'POST' }
    );

    const data = res.data || {};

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

    // Perbarui status setelah sync
    await loadUnit();

  } catch (err) {
    console.error('Sync OTA gagal:', err);

    showToast(
      'Sync ' + platform + ' gagal: ' + err.message,
      'error'
    );

  } finally {
    btnEl.disabled = false;
    btnEl.textContent = originalText;
  }
};

// =====================================================
// SUBMIT / SIMPAN PENGATURAN ICAL
// =====================================================
document.getElementById('formIcal').addEventListener(
  'submit',
  async function (e) {
    e.preventDefault();

    if (!currentUser || currentUser.role !== 'admin') {
      showToast(
        'Hanya Admin yang dapat mengatur URL iCal.',
        'error'
      );
      return;
    }

    if (!currentUnit) return;

    const btn = this.querySelector('button[type="submit"]');

    if (!btn || btn.disabled) return;

    const originalText = btn.textContent;

    const platforms = [
      {
        name: 'airbnb',
        url: document.getElementById('urlAirbnb').value.trim()
      },
      {
        name: 'booking',
        url: document.getElementById('urlBooking').value.trim()
      },
      {
        name: 'agoda',
        url: document.getElementById('urlAgoda').value.trim()
      },
      {
        name: 'trip',
        url: document.getElementById('urlTrip').value.trim()
      }
    ];

    let savedCount = 0;

    // Kunci form selama proses penyimpanan
    setFormLoading(true);
    btn.textContent = 'Menyimpan & Sync...';

    try {
      for (const p of platforms) {
        const existing = (currentUnit.otaSources || []).find(
          function (o) {
            return o.platform === p.name;
          }
        );

        // Tambah OTA baru
        if (p.url && !existing) {
          await apiFetch(
            '/api/units/' + icalUnitIdVal + '/ota-sources',
            {
              method: 'POST',
              body: JSON.stringify({
                platform: p.name,
                importUrl: p.url
              })
            }
          );

          savedCount++;

        // Perbarui URL OTA yang sudah ada
        } else if (
          p.url &&
          existing &&
          existing.importUrl !== p.url
        ) {
          await apiFetch(
            '/api/units/' + icalUnitIdVal +
            '/ota-sources/' + existing.id,
            {
              method: 'PATCH',
              body: JSON.stringify({
                importUrl: p.url
              })
            }
          );

          savedCount++;
        }
      }

      let msg = 'Pengaturan disimpan.';

      if (savedCount > 0) {
        msg += ' Auto-sync berjalan.';
      }

      sessionStorage.setItem(
        'unit-form-toast',
        JSON.stringify({
          message: msg,
          type: 'success'
        })
      );

      window.location.replace('/units');

    } catch (err) {
      console.error('Gagal simpan pengaturan iCal:', err);

      showToast(
        'Gagal simpan: ' + err.message,
        'error'
      );

      setFormLoading(false);
      btn.textContent = originalText;
    }
  }
);

// =====================================================
// INIT
// =====================================================
loadUnit();
