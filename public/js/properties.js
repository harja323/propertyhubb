
if (!requireAuth()) throw new Error('Not logged in');
const currentUser = getUser();

// Sembunyikan tombol tambah kalau bukan admin
if (currentUser && currentUser.role !== 'admin') {
  const addBtn = document.getElementById('btnAddProperty');
  if (addBtn) addBtn.style.display = 'none';
}

let allProps = [];

// Fungsi keamanan: Mencegah XSS
function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g,
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}

// =====================================================
// VISUAL FIX: PROPERTY CARD
// Warna disamakan dengan Availability
// Ukuran dan layout asli tetap dipertahankan (204px)
// =====================================================
if (!document.getElementById('property-card-fix')) {
  const style = document.createElement('style');
  style.id = 'property-card-fix';
  style.innerHTML = `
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

      /* Warna sama dengan Availability */
      position: relative !important;
      isolation: isolate !important;
      background: #1E293B !important;
      border: 2px solid #3B82F6 !important;
      border-radius: 12px !important;
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1),
                  0 4px 6px -4px rgba(0, 0, 0, 0.1) !important;
      transition: border-color 0.25s ease !important;
    }

    /* Lengkungan biru sama dengan Availability */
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

    /* Memastikan isi kartu tetap di atas dekorasi */
    #propertyList > .property-card > * {
      position: relative;
      z-index: 1;
    }

    /* Hover mengikuti warna biru Availability */
    #propertyList > .property-card:hover {
      border-color: #3B82F6 !important;
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1),
                  0 4px 6px -4px rgba(0, 0, 0, 0.1) !important;
    }

    @media (max-width: 768px) {
      #propertyList > .property-card {
        height: 204px !important;
        min-height: 204px !important;
        max-height: 204px !important;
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
    container.innerHTML = '<div class="col-span-full text-center py-10 text-slate-500 border border-[#334155] rounded-lg font-semibold">Belum ada properti.</div>';
    return;
  }

  container.innerHTML = allProps.map(p => {
    const actionButtons = (currentUser && currentUser.role === 'admin')
      ? `
        <div style="margin-top:auto; padding-top:8px; border-top:2px solid #64748B;">
          <div class="flex justify-end gap-2">
            <button onclick="editProp(${p.id})" class="px-2.5 py-1 text-[10px] font-bold text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 rounded border border-indigo-500/30 transition">✏️ Edit</button>
            <button onclick="deleteProp(${p.id})" class="px-2.5 py-1 text-[10px] font-bold text-red-400 bg-red-500/10 hover:bg-red-500/20 rounded border border-red-500/30 transition">🗑️ Hapus</button>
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
            <svg class="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg>
            <span class="truncate" title="${safePhone}">${safePhone}</span>
          </div>` : ''}
        </div>

        ${actionButtons}
      </div>
    `;
  }).join('');
}

// FUNGSI MENAMBAH BARIS UNIT (Fix anti-scroll-jump di HP)
window.addUnitInput = function(name = '', id = '') {
  const container = document.getElementById('unitInputsContainer');
  const div = document.createElement('div');
  div.className = 'flex gap-2 items-center unit-row animate-fade-in-down';

  const safeName = escapeHTML(name);
  const safeId = id ? escapeHTML(String(id)) : '';

  div.innerHTML = `
    <input type="hidden" class="unit-id-input" value="${safeId}">
    <input type="text" class="unit-name-input w-full px-4 py-2 bg-[#0F172A] border border-[#475569] rounded-md text-white text-sm focus:ring-1 focus:ring-indigo-500 outline-none" placeholder="Contoh: Kamar Mawar" value="${safeName}">
    <button type="button" onclick="this.parentElement.remove()" class="p-2 text-red-400 hover:bg-red-500/10 rounded transition">❌</button>
  `;

  container.appendChild(div);

  container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
  const newInput = div.querySelector('.unit-name-input');
  newInput.focus({ preventScroll: true });
};

window.openModal = function () {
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

window.deleteProp = async function (id) {
  if (!confirm('Yakin ingin menghapus properti ini? (Data unit di dalamnya juga akan dihapus)')) return;
  try {
    await apiFetch('/api/properties/' + id, { method: 'DELETE' });
    loadProperties();
  } catch (err) {
    showToast('Gagal hapus: ' + err.message, 'error');
  }
};

// Submit Form
document.getElementById('formProp').addEventListener('submit', async function (e) {
  e.preventDefault();
  const id = document.getElementById('propId').value;
  const btn = this.querySelector('button[type="submit"]');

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

  // --- VALIDASI ANTI-DOBEL NAMA UNIT ---
  const unitNames = units.map(u => u.name.toLowerCase());
  const hasDuplicate = unitNames.some((name, index) => unitNames.indexOf(name) !== index);

  if (hasDuplicate) {
    showToast('Gagal: Ada nama unit yang sama. Silakan bedakan namanya!', 'error');
    btn.disabled = false;
    btn.textContent = originalText;
    return;
  }
  // -------------------------------------

  const body = {
    name: document.getElementById('propName').value,
    ownerName: document.getElementById('propOwnerName').value,
    address: document.getElementById('propAddress').value,
    email: document.getElementById('propEmail').value,
    phone: document.getElementById('propPhone').value,
    units: units
  };

  try {
    if (id) {
      await apiFetch('/api/properties/' + id, { method: 'PATCH', body: JSON.stringify(body) });
    } else {
      await apiFetch('/api/properties', { method: 'POST', body: JSON.stringify(body) });
    }
    closeModal();
    loadProperties();
  } catch (err) {
    if (err.message.includes('Unique constraint')) {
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
