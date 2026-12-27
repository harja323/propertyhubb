if (!requireAuth()) throw new Error('Not logged in');

const currentUser = getUser();

if (!currentUser || currentUser.role !== 'admin') {
  showToast('Akses ditolak. Hanya admin yang bisa mengakses halaman ini.', 'error');
  setTimeout(function () {
    window.location.href = '/properties';
  }, 1200);
}

let editId = null;

// ===== Parse URL: ?id=X → edit mode =====
const urlParams = new URLSearchParams(window.location.search);
const idParam = urlParams.get('id');

if (idParam) {
  const num = Number(idParam);

  if (!isNaN(num) && num > 0) {
    editId = num;
    document.getElementById('propId').value = editId;
    document.getElementById('pageTitle').textContent = 'Edit Properti';
    document.title = 'Edit Properti - PropertyHub';
  }
}

// ===== Helpers =====
function escapeHTML(str) {
  if (str === null || str === undefined) return '';

  return String(str).replace(/[&<>'"]/g, tag => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[tag]));
}

// ===== Custom Confirm (dengan focus trap + XSS-safe) =====
function customConfirm(message, options = {}) {
  return new Promise(function (resolve) {
    const title = options.title || 'Konfirmasi';
    const confirmText = options.confirmText || 'Ya, Hapus';
    const cancelText = options.cancelText || 'Batal';

    const requestedColor = options.confirmColor || '#ef4444';
    const confirmColor = /^#[0-9a-fA-F]{6}$/.test(requestedColor)
      ? requestedColor
      : '#ef4444';

    if (!document.getElementById('confirm-anim-css')) {
      const st = document.createElement('style');
      st.id = 'confirm-anim-css';
      st.textContent = `
        @keyframes confirmFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes confirmPopIn {
          from {
            opacity: 0;
            transform: translateY(8px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `;
      document.head.appendChild(st);
    }

    // Simpan elemen yang fokus sebelumnya, buat restore setelah modal ditutup
    const previouslyFocused = document.activeElement;

    const overlay = document.createElement('div');
    overlay.id = 'customConfirmOverlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: 10020;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: rgba(0,0,0,0.60);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      animation: confirmFadeIn 0.18s ease;
    `;

    const modal = document.createElement('div');
    modal.style.cssText = `
      width: 100%;
      max-width: 380px;
      background: linear-gradient(
        165deg,
        rgba(255,255,255,0.14) 0%,
        rgba(255,255,255,0.06) 100%
      );
      border: 1px solid rgba(255,255,255,0.16);
      border-radius: 18px;
      box-shadow:
        inset 0 1px 0 rgba(255,255,255,0.24),
        0 24px 60px rgba(0,0,0,0.55);
      backdrop-filter: blur(34px) saturate(190%);
      -webkit-backdrop-filter: blur(34px) saturate(190%);
      padding: 22px;
      box-sizing: border-box;
      animation: confirmPopIn 0.2s ease;
      font-family: 'Plus Jakarta Sans', sans-serif;
      color: #F8FAFC;
    `;

    modal.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
        <div
          id="confirmIcon"
          style="
            width:38px;
            height:38px;
            border-radius:10px;
            display:flex;
            align-items:center;
            justify-content:center;
            flex-shrink:0;
            font-weight:800;
            font-size:18px;
          "
        >!</div>

        <div
          id="confirmTitle"
          style="font-size:16px;font-weight:800;color:#F8FAFC;"
        ></div>
      </div>

      <div
        id="confirmMessage"
        style="
          font-size:13px;
          line-height:1.6;
          color:#CBD5E1;
          margin-bottom:20px;
          word-break:break-word;
        "
      ></div>

      <div style="display:flex;justify-content:flex-end;gap:10px;">
        <button
          type="button"
          id="confirmCancelBtn"
          style="
            padding:10px 16px;
            border-radius:0.75rem;
            border:1px solid rgba(255,255,255,0.14);
            background:rgba(255,255,255,0.04);
            color:#F8FAFC;
            font-size:13px;
            font-weight:700;
            cursor:pointer;
            font-family:inherit;
          "
        ></button>

        <button
          type="button"
          id="confirmOkBtn"
          style="
            padding:10px 16px;
            border-radius:0.75rem;
            border:none;
            color:#FFFFFF;
            font-size:13px;
            font-weight:700;
            cursor:pointer;
            font-family:inherit;
          "
        ></button>
      </div>
    `;

    const icon = modal.querySelector('#confirmIcon');
    const titleElement = modal.querySelector('#confirmTitle');
    const messageElement = modal.querySelector('#confirmMessage');
    const cancelBtn = modal.querySelector('#confirmCancelBtn');
    const okBtn = modal.querySelector('#confirmOkBtn');

    icon.style.background = confirmColor + '1f';
    icon.style.color = confirmColor;

    titleElement.textContent = title;
    messageElement.textContent = message;
    cancelBtn.textContent = cancelText;
    okBtn.textContent = confirmText;

    okBtn.style.background = confirmColor;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    // Kunci scroll body selama modal kebuka
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    let isResolved = false;

    function cleanup(result) {
      if (isResolved) return;

      isResolved = true;

      document.removeEventListener('keydown', onKeyDown);
      overlay.remove();

      // Restore body scroll
      document.body.style.overflow = prevOverflow;

      // Restore focus ke elemen sebelumnya
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        try { previouslyFocused.focus(); } catch (e) {}
      }

      resolve(result);
    }

    function onKeyDown(e) {
      // Escape = cancel
      if (e.key === 'Escape') {
        cleanup(false);
        return;
      }

      // Focus trap: Tab cuma muter di dalam modal
      if (e.key === 'Tab') {
        const focusables = [cancelBtn, okBtn];
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          // Shift+Tab dari elemen pertama → lompat ke terakhir
          if (document.activeElement === first || !modal.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          // Tab dari elemen terakhir → lompat ke pertama
          if (document.activeElement === last || !modal.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    }

    cancelBtn.addEventListener('click', function () {
      cleanup(false);
    });

    okBtn.addEventListener('click', function () {
      cleanup(true);
    });

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) {
        cleanup(false);
      }
    });

    document.addEventListener('keydown', onKeyDown);

    setTimeout(function () {
      if (!isResolved) okBtn.focus();
    }, 30);
  });
}

// ===== Unit Management (nama + tipe + roomCount) =====
window.addUnitInput = function (name = '', id = '', type = '', roomCount = 1) {
  const container = document.getElementById('unitInputsContainer');

  const div = document.createElement('div');
  div.className = 'unit-row animate-fade-in-down';

  const safeName = escapeHTML(name);
  const safeType = escapeHTML(type || 'Standard');
  const safeId = id ? escapeHTML(String(id)) : '';
  const safeRoomCount = (Number.isInteger(Number(roomCount)) && Number(roomCount) >= 1)
    ? Number(roomCount) : 1;

  div.innerHTML = `
    <input type="hidden" class="unit-id-input" value="${safeId}">

    <input
      type="text"
      class="unit-name-input"
      placeholder="Nama unit"
      value="${safeName}"
    >

    <input
      type="text"
      class="unit-type-input"
      placeholder="Villa / Standard / Deluxe"
      value="${safeType}"
    >

    <div class="unit-room-wrap">
      <span class="unit-room-prefix">Kamar</span>
      <input
        type="number"
        class="unit-roomcount-input"
        min="1"
        value="${safeRoomCount}"
      >
    </div>

    <button
      type="button"
      class="btn-remove-unit"
      title="Hapus Unit"
    >❌</button>
  `;

  container.appendChild(div);

  const newInput = div.querySelector('.unit-name-input');
  newInput.focus({ preventScroll: true });

  container.scrollTo({
    top: container.scrollHeight,
    behavior: 'smooth'
  });

  if (typeof container.scrollTo !== 'function') {
    container.scrollTop = container.scrollHeight;
  }

  const removeBtn = div.querySelector('.btn-remove-unit');

  removeBtn.addEventListener('click', async function () {
    const currentName = newInput.value.trim() || 'ini';

    const ok = await customConfirm(
      'Yakin ingin menghapus unit (' + currentName + ')?',
      {
        title: 'Hapus Unit',
        confirmText: 'Ya, Hapus',
        cancelText: 'Batal',
        confirmColor: '#ef4444'
      }
    );

    if (ok) {
      div.remove();
    }
  });
};

// ===== Loading state untuk form =====
function setFormLoading(isLoading) {
  const form = document.getElementById('formProp');
  const btnSubmit = form ? form.querySelector('button[type="submit"]') : null;
  const btnCancel = form ? form.querySelector('a.btn-ghost') : null;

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

// ===== Load Property (Edit Mode) =====
async function loadProperty() {
  if (!editId) return;

  setFormLoading(true);

  try {
    const res = await apiFetch('/api/properties/' + editId);
    const p = res.data;

    if (!p) {
      showToast('Properti tidak ditemukan.', 'error');

      setTimeout(function () {
        window.location.href = '/properties';
      }, 1200);

      return;
    }

    document.getElementById('propName').value = p.name || '';
    document.getElementById('propOwnerName').value = p.ownerName || '';
    document.getElementById('propAddress').value = p.address || '';
    document.getElementById('propEmail').value = p.email || '';
    document.getElementById('propPhone').value = p.phone || '';

    if (p.units && p.units.length > 0) {
      p.units.forEach(u => addUnitInput(
        u.name,
        u.id,
        u.type || 'Standard',
        u.roomCount || 1
      ));
    }

  } catch (err) {
    showToast('Gagal memuat data: ' + err.message, 'error');

    setTimeout(function () {
      window.location.href = '/properties';
    }, 1200);

  } finally {
    setFormLoading(false);
  }
}

// ===== Submit =====
document.getElementById('formProp').addEventListener('submit', async function (e) {
  e.preventDefault();

  if (!currentUser || currentUser.role !== 'admin') {
    showToast('Akses ditolak.', 'error');
    return;
  }

  const btn = this.querySelector('button[type="submit"]');

  if (!btn || btn.disabled) return;

  // Validasi nama properti
  const propNameInput = document.getElementById('propName');
  const propName = propNameInput.value.trim();

  if (!propName) {
    showToast('Nama properti wajib diisi!', 'error');
    propNameInput.focus();
    return;
  }

  // Ambil data unit (nama + tipe + roomCount)
  const unitRows = document.querySelectorAll('.unit-row');
  const units = [];
  const emptyRowNumbers = [];
  const invalidTypeRows = [];
  const invalidRoomRows = [];
  const seenNames = {};

  unitRows.forEach((row, idx) => {
    const unitId = row.querySelector('.unit-id-input').value;
    const nameEl = row.querySelector('.unit-name-input');
    const typeEl = row.querySelector('.unit-type-input');
    const roomEl = row.querySelector('.unit-roomcount-input');

    const unitName = nameEl ? nameEl.value.trim() : '';
    const unitType = typeEl ? typeEl.value.trim() : '';
    const unitRoomVal = roomEl ? Number(roomEl.value) : NaN;

    if (unitName === '') {
      emptyRowNumbers.push(idx + 1);
      return;
    }

    if (unitType === '') {
      invalidTypeRows.push(idx + 1);
      return;
    }

    if (!Number.isInteger(unitRoomVal) || unitRoomVal < 1) {
      invalidRoomRows.push(idx + 1);
      return;
    }

    const norm = unitName.toLowerCase().replace(/\s+/g, ' ');
    seenNames[norm] = (seenNames[norm] || 0) + 1;

    units.push({
      id: unitId ? Number(unitId) : null,
      name: unitName,
      type: unitType,
      roomCount: unitRoomVal
    });
  });

  if (emptyRowNumbers.length > 0) {
    const info = emptyRowNumbers.length === 1
      ? 'Unit baris ke-' + emptyRowNumbers[0]
      : 'Unit baris ke-' + emptyRowNumbers.join(', ');

    showToast(info + ' belum diberi nama. Isi atau hapus dulu!', 'error');
    return;
  }

  if (invalidTypeRows.length > 0) {
    const info = invalidTypeRows.length === 1
      ? 'Unit baris ke-' + invalidTypeRows[0]
      : 'Unit baris ke-' + invalidTypeRows.join(', ');

    showToast(info + ' belum diisi tipe kamarnya!', 'error');
    return;
  }

  if (invalidRoomRows.length > 0) {
    const info = invalidRoomRows.length === 1
      ? 'Unit baris ke-' + invalidRoomRows[0]
      : 'Unit baris ke-' + invalidRoomRows.join(', ');

    showToast(info + ' jumlah kamar harus angka bulat minimal 1!', 'error');
    return;
  }

  const dupNames = Object.keys(seenNames).filter(n => seenNames[n] > 1);
  if (dupNames.length > 0) {
    showToast('Ada nama unit yang sama. Silakan bedakan namanya!', 'error');
    return;
  }

  // Data yang dikirim ke API
  const body = {
    name: propName,
    ownerName: document.getElementById('propOwnerName').value.trim(),
    address: document.getElementById('propAddress').value.trim(),
    email: document.getElementById('propEmail').value.trim(),
    phone: document.getElementById('propPhone').value.trim(),
    units: units
  };

  const originalText = btn.textContent;

  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    if (editId) {
      await apiFetch('/api/properties/' + editId, {
        method: 'PATCH',
        body: JSON.stringify(body)
      });

      sessionStorage.setItem('property-form-toast', JSON.stringify({
        message: 'Properti berhasil diperbarui.',
        type: 'success'
      }));

    } else {
      await apiFetch('/api/properties', {
        method: 'POST',
        body: JSON.stringify(body)
      });

      sessionStorage.setItem('property-form-toast', JSON.stringify({
        message: 'Properti berhasil ditambahkan.',
        type: 'success'
      }));
    }

    // replace() supaya back button nggak balik ke form
    window.location.replace('/properties');

  } catch (err) {
    console.error('Gagal simpan:', err);

    if (err.message && err.message.includes('Unique constraint')) {
      showToast('Nama unit tidak boleh ada yang sama!', 'error');
    } else {
      showToast('Gagal simpan: ' + err.message, 'error');
    }

    btn.disabled = false;
    btn.textContent = originalText;
  }
});

// ===== Init =====
loadProperty();