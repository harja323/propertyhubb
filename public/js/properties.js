if (!requireAuth()) throw new Error('Not logged in');
const currentUser = getUser();

// Sembunyikan tombol tambah kalau bukan admin
if (currentUser && currentUser.role !== 'admin') {
  const addBtn = document.getElementById('btnAddProperty');
  if (addBtn) addBtn.style.display = 'none';
}

let allProps = [];
let isDeletingProperty = false;

// --- VARIABEL PAGINATION (TAMBAHAN) ---
let currentPage = 1;
let itemsPerPage = 12;

function updateItemsPerPage() {
  if (window.innerWidth <= 768) {
    itemsPerPage = 5;
  } else {
    itemsPerPage = 12;
  }
}
updateItemsPerPage();

window.addEventListener('resize', function () {
  const oldItemsPerPage = itemsPerPage;
  updateItemsPerPage();

  if (oldItemsPerPage !== itemsPerPage) {
    currentPage = 1;
    renderGrid();
  }
});
// ----------------------------------------

// Fungsi keamanan: Mencegah XSS
function escapeHTML(str) {
  if (str === null || str === undefined) return '';

  return String(str).replace(/[&<>'"]/g,
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag])
  );
}

// =====================================================
// VISUAL FIX: PROPERTY CARD + PAGINATION
// Warna disamakan dengan Availability
// Ukuran dan layout asli tetap dipertahankan (204px)
// =====================================================
if (!document.getElementById('property-card-fix')) {
  const style = document.createElement('style');
  style.id = 'property-card-fix';
  style.innerHTML = `
    main {
      position: relative !important;
      padding-bottom: 90px !important;
    }

    #paginationContainer {
      position: absolute !important;
      bottom: 20px !important;
      right: 40px !important;
      display: flex !important;
      gap: 4px !important;
      margin: 0 !important;
      padding: 0 !important;
      z-index: 9999 !important;
    }

    #paginationContainer button {
      pointer-events: auto !important;
      cursor: pointer !important;
    }

    #propertyList {
      align-items: start !important;
    }

    #propertyList > .property-card {
      box-sizing: border-box !important;
      height: 204px !important;
      min-height: 204px !important;
      max-height: 204px !important;
      overflow: hidden !important;
      align-self: start !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: flex-start !important;
      position: relative !important;
      isolation: isolate !important;
      background: #1E293B !important;
      border: 2px solid #3B82F6 !important;
      border-radius: 12px !important;
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1),
                  0 4px 6px -4px rgba(0, 0, 0, 0.1) !important;
      transition: border-color 0.25s ease !important;
    }

    #propertyList > .property-card::before {
      content: "";
      position: absolute;
      top: 0;
      right: 0;
      width: 64px;
      height: 64px;
      background: rgba(59, 130, 246, 0.10);
      border-bottom-left-radius: 100%;
      pointer-events: none;
      z-index: 0;
    }

    #propertyList > .property-card > * {
      position: relative;
      z-index: 1;
    }

    #propertyList > .property-card:hover {
      border-color: #3B82F6 !important;
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1),
                  0 4px 6px -4px rgba(0, 0, 0, 0.1) !important;
    }

    @media (max-width: 768px) {
      main {
        padding-bottom: 70px !important;
      }

      #paginationContainer {
        right: 20px !important;
        bottom: 15px !important;
        z-index: 40 !important;
      }
    }
  `;
  document.head.appendChild(style);
}

async function loadProperties() {
  try {
    const res = await apiFetch('/api/properties');
    allProps = res.data || [];
    renderGrid();
  } catch (err) {
    console.error(err);
    document.getElementById('propertyList').innerHTML = '<div class="col-span-full text-center py-10 text-red-400 font-semibold">Gagal memuat data properti.</div>';
  }
}

function renderGrid() {
  const container = document.getElementById('propertyList');

  if (allProps.length === 0) {
    currentPage = 1;
    container.innerHTML = '<div class="col-span-full text-center py-10 text-slate-500 border border-[#334155] rounded-lg font-semibold">Belum ada properti.</div>';
    renderPagination(1);
    return;
  }

  // === LOGIKA PAGINATION (TAMBAHAN) ===
  const totalPages = Math.ceil(allProps.length / itemsPerPage);

  if (currentPage > totalPages) currentPage = totalPages;
  if (currentPage < 1) currentPage = 1;

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedProps = allProps.slice(startIndex, endIndex);
  // ====================================

  container.innerHTML = paginatedProps.map(p => {
    const actionButtons = (currentUser && currentUser.role === 'admin')
      ? `
        <div style="margin-top:auto; padding-top:8px; border-top:2px solid #64748B;">
          <div class="flex justify-end gap-2">
            <button onclick="editProp(${Number(p.id)})" class="px-2.5 py-1 text-[10px] font-bold text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 rounded border border-indigo-500/30 transition">✏️ Edit</button>
            <button onclick="deleteProp(${Number(p.id)})" class="px-2.5 py-1 text-[10px] font-bold text-red-400 bg-red-500/10 hover:bg-red-500/20 rounded border border-red-500/30 transition">🗑️ Hapus</button>
          </div>
        </div>
      ` : '';

    const safeName = escapeHTML(p.name);
    const safeOwner = escapeHTML(p.ownerName || '-');
    const safeAddress = escapeHTML(p.address || 'Alamat belum diisi');
    const safeEmail = p.email ? escapeHTML(p.email) : '';
    const safePhone = p.phone ? escapeHTML(p.phone) : '';

    return `
      <div class="property-card bg-[#1E293B] border-2 border-blue-500 rounded-xl shadow-lg p-4 flex flex-col overflow-hidden"
           style="box-sizing:border-box; height:204px; min-height:204px; max-height:204px; justify-content:flex-start;">

        <div class="flex items-center gap-2.5" style="margin-bottom:10px;">
          <div class="w-7 h-7 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center flex-shrink-0">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
          </div>
          <h3 class="font-bold text-base text-white truncate" title="${safeName}">${safeName}</h3>
        </div>

        <div class="flex flex-col gap-1.5 min-w-0">
          <div class="text-xs text-gray-300 flex items-center gap-2 min-w-0">
            <svg class="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
            <span class="font-bold text-indigo-400 truncate" title="${safeOwner}">${safeOwner}</span>
          </div>

          <div class="text-xs font-medium text-gray-300 flex items-center gap-2 min-w-0">
            <svg class="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
            <span class="truncate" title="${safeAddress}">${safeAddress}</span>
          </div>

          ${safeEmail ? `
          <div class="text-xs font-medium text-gray-300 flex items-center gap-2 min-w-0">
            <svg class="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>
            <span class="truncate" title="${safeEmail}">${safeEmail}</span>
          </div>` : ''}

          ${safePhone ? `
          <div class="text-xs font-medium text-gray-300 flex items-center gap-2 min-w-0">
            <svg class="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a2 2 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg>
            <span class="truncate" title="${safePhone}">${safePhone}</span>
          </div>` : ''}
        </div>

        ${actionButtons}
      </div>
    `;
  }).join('');

  renderPagination(totalPages || 1);
}

// === FUNGSI PAGINATION (TAMBAHAN) ===
function renderPagination(totalPages) {
  const listContainer = document.getElementById('propertyList');
  let paginationContainer = document.getElementById('paginationContainer');

  if (!paginationContainer) {
    paginationContainer = document.createElement('div');
    paginationContainer.id = 'paginationContainer';
    listContainer.parentNode.insertBefore(paginationContainer, listContainer.nextSibling);
  }

  const pages = Math.max(1, totalPages);
  let html = '';

  // PREV
  const prevDisabled = currentPage === 1;
  html += `<button type="button" onclick="changePage(${currentPage - 1})" ${prevDisabled ? 'disabled' : ''} class="px-2 py-1 text-xs text-slate-400 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed">Prev</button>`;

  // NOMOR HALAMAN
  const maxVisible = 3;
  let startPage = Math.max(1, currentPage - 1);
  let endPage = Math.min(pages, startPage + maxVisible - 1);

  if (endPage - startPage + 1 < maxVisible) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  for (let i = startPage; i <= endPage; i++) {
    const isActive = currentPage === i;
    const btnClass = isActive ? 'text-blue-400 font-bold' : 'text-slate-400 hover:text-white';

    html += `<button type="button" onclick="changePage(${i})" class="w-6 h-6 flex items-center justify-center text-xs transition ${btnClass}">${i}</button>`;
  }

  // NEXT
  const nextDisabled = currentPage === pages;
  html += `<button type="button" onclick="changePage(${currentPage + 1})" ${nextDisabled ? 'disabled' : ''} class="px-2 py-1 text-xs text-slate-400 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed">Next</button>`;

  paginationContainer.innerHTML = html;
}

window.changePage = function (page) {
  currentPage = page;
  renderGrid();
};
// ====================================

// FUNGSI MENAMBAH BARIS UNIT (Fix anti-scroll-jump di HP)
window.addUnitInput = function(name = '', id = '') {
  const container = document.getElementById('unitInputsContainer');
  const div = document.createElement('div');
  div.className = 'flex gap-2 items-center unit-row animate-fade-in-down';

  const safeName = escapeHTML(name);
  const safeId = id ? escapeHTML(String(id)) : '';

  div.innerHTML = `
    <input type="hidden" class="unit-id-input" value="${safeId}">
    <input type="text" class="unit-name-input w-full px-4 py-2 bg-[#0F172A] border border-[#475569] rounded-md text-white text-sm focus:ring-1 focus:ring-indigo-500 outline-none" value="${safeName}">
    <button type="button" onclick="this.parentElement.remove()" class="p-2 text-red-400 hover:bg-red-500/10 rounded transition">❌</button>
  `;

  container.appendChild(div);

  container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });

  const newInput = div.querySelector('.unit-name-input');
  newInput.focus({ preventScroll: true });
};

window.openModal = function () {
  if (!currentUser || currentUser.role !== 'admin') {
    showToast('Anda tidak memiliki izin menambah properti.', 'error');
    return;
  }

  document.getElementById('formProp').reset();
  document.getElementById('propId').value = '';
  document.getElementById('unitInputsContainer').innerHTML = '';
  document.getElementById('modalTitle').textContent = 'Tambah Properti';
  document.getElementById('modalProp').classList.remove('hidden');
  document.getElementById('modalProp').classList.add('flex');
};

window.closeModal = function () {
  document.getElementById('modalProp').classList.add('hidden');
  document.getElementById('modalProp').classList.remove('flex');
};

// Tutup modal kalau klik di luar area kotak (backdrop)
document.getElementById('modalProp').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});

window.editProp = function (id) {
  if (!currentUser || currentUser.role !== 'admin') {
    showToast('Anda tidak memiliki izin mengedit properti.', 'error');
    return;
  }

  const p = allProps.find(x => x.id === id);
  if (!p) return;

  document.getElementById('propId').value = p.id;
  document.getElementById('propName').value = p.name;
  document.getElementById('propOwnerName').value = p.ownerName || '';
  document.getElementById('propAddress').value = p.address || '';
  document.getElementById('propEmail').value = p.email || '';
  document.getElementById('propPhone').value = p.phone || '';

  const container = document.getElementById('unitInputsContainer');
  container.innerHTML = '';

  if (p.units && p.units.length > 0) {
    p.units.forEach(u => addUnitInput(u.name, u.id));
  }

  document.getElementById('modalTitle').textContent = 'Edit Properti';
  document.getElementById('modalProp').classList.remove('hidden');
  document.getElementById('modalProp').classList.add('flex');
};


// =====================================================
// MODAL KONFIRMASI HAPUS PROPERTI
// PERBAIKAN UKURAN MODAL
// =====================================================
function confirmDeleteProperty(propertyName) {
  return new Promise((resolve) => {
    const existingModal = document.getElementById('deletePropertyModal');
    if (existingModal) existingModal.remove();

    const modal = document.createElement('div');
    modal.id = 'deletePropertyModal';

    Object.assign(modal.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '9999',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxSizing: 'border-box',
      width: '100%',
      minHeight: '100vh',
      padding: '16px',
      background: 'rgba(2, 6, 23, 0.78)',
      backdropFilter: 'blur(6px)',
      WebkitBackdropFilter: 'blur(6px)'
    });

    modal.innerHTML = `
      <div id="deletePropertyDialog">
        <div style="
          display:flex;
          align-items:flex-start;
          gap:14px;
        ">
          <div style="
            width:44px;
            height:44px;
            min-width:44px;
            display:flex;
            align-items:center;
            justify-content:center;
            border-radius:12px;
            border:1px solid rgba(239,68,68,0.22);
            background:rgba(239,68,68,0.10);
            color:#F87171;
          ">
            <svg style="width:23px;height:23px;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 9v3.75m0 3h.008v.008H12v-.008zM10.29 3.86l-7.1 12.3A2 2 0 004.92 19h14.16a2 2 0 001.73-2.84l-7.1-12.3a2 2 0 00-3.46 0z"></path>
            </svg>
          </div>

          <div style="flex:1;min-width:0;">
            <h3 style="
              margin:0;
              color:#FFFFFF;
              font-size:18px;
              line-height:1.4;
              font-weight:700;
            ">Hapus Property?</h3>

            <p style="
              margin:9px 0 0;
              color:#CBD5E1;
              font-size:13px;
              line-height:1.6;
            ">
              Apakah kamu yakin ingin menghapus property
              <span id="deletePropertyName" style="font-weight:700;color:#FFFFFF;"></span>?
            </p>

            <div style="
              margin-top:15px;
              padding:16px 12px 11px;
              border-radius:9px;
              border:1px solid rgba(239,68,68,0.18);
              background:rgba(239,68,68,0.07);
            ">
              <p style="
                margin:0;
                color:#FCA5A5;
                font-size:12px;
                line-height:1.6;
              ">
                Semua data unit di dalam property ini juga akan dihapus.
                Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>
          </div>
        </div>

        <div style="
          display:flex;
          justify-content:flex-end;
          gap:10px;
          margin-top:18px;
          padding-top:17px;
          border-top:1px solid #334155;
        ">
          <button
            type="button"
            id="cancelDeleteProperty"
            style="
              border:1px solid #475569;
              background:#253449;
              color:#E2E8F0;
              border-radius:8px;
              padding:10px 18px;
              font-size:13px;
              font-weight:600;
              cursor:pointer;
              transition:background 0.2s ease;
            ">
            Batal
          </button>

          <button
            type="button"
            id="confirmDeleteProperty"
            style="
              border:1px solid rgba(248,113,113,0.35);
              background:#DC2626;
              color:#FFFFFF;
              border-radius:8px;
              padding:10px 18px;
              font-size:13px;
              font-weight:700;
              cursor:pointer;
              transition:background 0.2s ease;
            ">
            Ya, Hapus
          </button>
        </div>
      </div>
    `;

    const dialog = modal.querySelector('#deletePropertyDialog');

    Object.assign(dialog.style, {
      display: 'block',
      position: 'relative',
      boxSizing: 'border-box',
      width: '100%',
      maxWidth: '448px',
      minWidth: '0',
      height: 'auto',
      maxHeight: 'calc(100vh - 32px)',
      overflowY: 'auto',
      padding: '8px 20px',
      borderRadius: '12px',
      border: '1px solid #334155',
      background: '#1E293B',
      boxShadow: '0 20px 40px rgba(0,0,0,0.35)'
    });

    document.body.appendChild(modal);

    const nameElement = modal.querySelector('#deletePropertyName');
    nameElement.textContent = propertyName || 'ini';

    const cancelButton = modal.querySelector('#cancelDeleteProperty');
    const confirmButton = modal.querySelector('#confirmDeleteProperty');

    let isClosed = false;

    const closeModal = (confirmed) => {
      if (isClosed) return;
      isClosed = true;

      document.removeEventListener('keydown', handleEscape);
      modal.remove();
      resolve(confirmed);
    };

    cancelButton.addEventListener('mouseenter', () => {
      cancelButton.style.background = '#334155';
    });

    cancelButton.addEventListener('mouseleave', () => {
      cancelButton.style.background = '#253449';
    });

    confirmButton.addEventListener('mouseenter', () => {
      confirmButton.style.background = '#B91C1C';
    });

    confirmButton.addEventListener('mouseleave', () => {
      confirmButton.style.background = '#DC2626';
    });

    cancelButton.addEventListener('click', () => {
      closeModal(false);
    });

    confirmButton.addEventListener('click', () => {
      closeModal(true);
    });

    modal.addEventListener('click', (event) => {
      if (event.target === modal) closeModal(false);
    });

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        closeModal(false);
      }
    };

    document.addEventListener('keydown', handleEscape);

    cancelButton.focus();
  });
}

// =====================================================
// HAPUS PROPERTI
// Pengaman hak akses dan klik berulang
// =====================================================
window.deleteProp = async function (id) {
  if (!currentUser || currentUser.role !== 'admin') {
    showToast('Anda tidak memiliki izin menghapus properti.', 'error');
    return;
  }

  if (isDeletingProperty) return;

  const property = allProps.find(p => String(p.id) === String(id));
  if (!property) return;

  isDeletingProperty = true;

  try {
    const confirmed = await confirmDeleteProperty(property.name);

    if (!confirmed) return;

    await apiFetch('/api/properties/' + encodeURIComponent(id), {
      method: 'DELETE'
    });

    await loadProperties();

    showToast('Properti berhasil dihapus.', 'success');

  } catch (err) {
    console.error('Gagal menghapus properti:', err);
    showToast('Gagal hapus: ' + err.message, 'error');

  } finally {
    isDeletingProperty = false;
  }
};

// Submit Form
document.getElementById('formProp').addEventListener('submit', async function (e) {
  e.preventDefault();

  if (!currentUser || currentUser.role !== 'admin') {
    showToast('Anda tidak memiliki izin menyimpan properti.', 'error');
    return;
  }

  const id = document.getElementById('propId').value;
  const btn = this.querySelector('button[type="submit"]');

  if (!btn || btn.disabled) return;

  const originalText = btn.textContent;

  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  // Ambil data unit
  const unitRows = document.querySelectorAll('.unit-row');
  const units = [];

  unitRows.forEach(row => {
    const unitId = row.querySelector('.unit-id-input').value;
    const unitName = row.querySelector('.unit-name-input').value.trim();

    if (unitName !== '') {
      units.push({
        id: unitId ? Number(unitId) : null,
        name: unitName
      });
    }
  });

  // =====================================================
  // VALIDASI ANTI-DOBEL NAMA UNIT
  // Mengabaikan perbedaan huruf besar/kecil dan spasi
  // =====================================================
  const unitNames = units.map(u =>
    u.name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('id')
  );

  const hasDuplicate = new Set(unitNames).size !== unitNames.length;

  if (hasDuplicate) {
    showToast('Gagal: Ada nama unit yang sama. Silakan bedakan namanya!', 'error');
    btn.disabled = false;
    btn.textContent = originalText;
    return;
  }

  const body = {
    name: document.getElementById('propName').value.trim(),
    ownerName: document.getElementById('propOwnerName').value.trim(),
    address: document.getElementById('propAddress').value.trim(),
    email: document.getElementById('propEmail').value.trim(),
    phone: document.getElementById('propPhone').value.trim(),
    units: units
  };

  try {
    if (id) {
      await apiFetch('/api/properties/' + encodeURIComponent(id), {
        method: 'PATCH',
        body: JSON.stringify(body)
      });
    } else {
      await apiFetch('/api/properties', {
        method: 'POST',
        body: JSON.stringify(body)
      });
    }

    // Kalau baru tambah, balik ke halaman 1 supaya item baru kelihatan
    if (!id) currentPage = 1;

    closeModal();
    await loadProperties();

    showToast(
      id ? 'Properti berhasil diperbarui.' : 'Properti berhasil ditambahkan.',
      'success'
    );

  } catch (err) {
    console.error('Gagal menyimpan properti:', err);

    if (err.message && err.message.includes('Unique constraint')) {
      showToast('Gagal: Nama unit tidak boleh ada yang sama!', 'error');
    } else {
      showToast('Gagal simpan: ' + err.message, 'error');
    }

  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }
});

// Jalankan saat halaman dimuat
loadProperties();