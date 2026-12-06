if (!requireAuth()) throw new Error('Not logged in');
const user = getUser();
if (user.role !== 'admin') {
  alert('Akses ditolak. Hanya Admin yang bisa mengakses halaman ini.');
  window.location.href = '/';
}

let allUsers = [];
let allProperties = []; // <--- Variabel baru untuk nyimpen data properti

async function loadData() {
  try {
    // 1. Ambil data Staff
    const resUsers = await apiFetch('/api/users');
    allUsers = resUsers.data || [];
    renderTable();

    // 2. Ambil data Semua Properti (buat checkbox)
    const resProps = await apiFetch('/api/properties');
    allProperties = resProps.data || [];
  } catch (err) {
    console.error(err);
    alert('Gagal memuat data: ' + err.message);
  }
}

function renderTable() {
  const tbody = document.getElementById('userTableBody');
  if (allUsers.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center py-8 text-gray-400 font-semibold">Belum ada data staff.</td></tr>';
    return;
  }

  tbody.innerHTML = allUsers.map(function (u) {
    const isActive = u.status === 'active';
    const statusBadge = isActive 
      ? '<span class="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-green-500/20 text-green-400 border border-green-500/20">Aktif</span>'
      : '<span class="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-red-500/20 text-red-400 border border-red-500/20">Nonaktif</span>';
    
    const roleBadge = u.role === 'admin'
      ? '<span class="text-indigo-400 font-bold">Admin</span>'
      : '<span class="text-gray-300 font-semibold">Owner</span>';

    return '<tr class="hover:bg-white/5 transition">' +
      '<td class="px-6 py-4 font-bold text-white">' + u.fullName + '</td>' +
      '<td class="px-6 py-4 text-sm text-gray-300">' + u.email + '</td>' +
      '<td class="px-6 py-4 text-sm">' + roleBadge + '</td>' +
      '<td class="px-6 py-4">' + statusBadge + '</td>' +
      '<td class="px-6 py-4 text-right">' +
        '<div class="flex justify-end gap-2">' +
          '<button onclick="openEditUser(' + u.id + ')" class="p-2 bg-white/5 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition" title="Edit">' +
            '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>' +
          '</button>' +
          '<button onclick="deleteUser(' + u.id + ')" class="p-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg transition" title="Hapus">' +
            '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>' +
          '</button>' +
        '</div>' +
      '</td>' +
    '</tr>';
  }).join('');
}

// Fungsi buat nampilin checkbox properti di dalam modal
function renderPropertyCheckboxes(assignedProperties = []) {
  const container = document.getElementById('propertyCheckboxes');
  const assignedIds = assignedProperties.map(p => p.id);

  if (allProperties.length === 0) {
    container.innerHTML = '<p class="text-xs text-gray-500">Belum ada properti di database.</p>';
    return;
  }

  container.innerHTML = allProperties.map(p => {
    const isChecked = assignedIds.includes(p.id) ? 'checked' : '';
    return `
      <label class="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
        <input type="checkbox" value="${p.id}" ${isChecked} class="w-4 h-4 rounded border-gray-500 text-indigo-600 focus:ring-indigo-500 bg-[#0F172A]">
        ${p.name}
      </label>
    `;
  }).join('');
}

window.openAddUser = function () {
  document.getElementById('formUser').reset();
  document.getElementById('editUserId').value = '';
  document.getElementById('userModalTitle').textContent = 'Tambah Staff Baru';
  document.getElementById('passwordContainer').classList.remove('hidden');
  document.getElementById('statusContainer').classList.add('hidden');
  document.getElementById('userPassword').required = true;
  
  // Tampilkan checkbox properti (kosong) untuk staff baru
  document.getElementById('propertyContainer').classList.remove('hidden');
  renderPropertyCheckboxes([]); 

  const modal = document.getElementById('modalUser');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
};

window.openEditUser = function (id) {
  const u = allUsers.find(function (x) { return x.id === id; });
  if (!u) return;
  
  document.getElementById('formUser').reset();
  document.getElementById('editUserId').value = u.id;
  document.getElementById('userName').value = u.fullName;
  document.getElementById('userEmail').value = u.email;
  document.getElementById('userEmail').disabled = true; 
  document.getElementById('userRole').value = u.role;
  document.getElementById('userStatus').value = u.status;
  
  document.getElementById('userModalTitle').textContent = 'Edit Staff';
  document.getElementById('passwordContainer').classList.add('hidden'); 
  document.getElementById('userPassword').required = false;
  document.getElementById('statusContainer').classList.remove('hidden');
  
  // Tampilkan checkbox properti yang udah dimiliki staff ini
  if (u.role === 'admin') {
    document.getElementById('propertyContainer').classList.add('hidden'); // Admin gapapa disembunyiin
  } else {
    document.getElementById('propertyContainer').classList.remove('hidden');
    renderPropertyCheckboxes(u.properties || []); 
  }
  
  const modal = document.getElementById('modalUser');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
};

window.closeUserModal = function () {
  document.getElementById('userEmail').disabled = false; 
  const modal = document.getElementById('modalUser');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
};

window.deleteUser = async function (id) {
  if (!confirm('Yakin ingin menghapus staff ini secara permanen?')) return;
  try {
    await apiFetch('/api/users/' + id, { method: 'DELETE' });
    loadData();
  } catch (err) {
    alert('Gagal hapus: ' + err.message);
  }
};

document.getElementById('formUser').addEventListener('submit', async function (e) {
  e.preventDefault();
  const btn = this.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  const editId = document.getElementById('editUserId').value;
  
  // Ambil properti yang dicentang
  const checkedProps = Array.from(document.querySelectorAll('#propertyCheckboxes input[type="checkbox"]:checked'))
                           .map(cb => Number(cb.value));
  
  try {
    if (editId) {
      const body = {
        fullName: document.getElementById('userName').value,
        role: document.getElementById('userRole').value,
        status: document.getElementById('userStatus').value,
        propertyIds: checkedProps // <--- Kirim ID properti yang dicentang
      };
      await apiFetch('/api/users/' + editId, { method: 'PATCH', body: JSON.stringify(body) });
    } else {
      const body = {
        fullName: document.getElementById('userName').value,
        email: document.getElementById('userEmail').value,
        password: document.getElementById('userPassword').value,
        role: document.getElementById('userRole').value,
        propertyIds: checkedProps // <--- Kirim ID properti (walaupun backend belum nge-handle ini di create, gpp)
      };
      await apiFetch('/api/users', { method: 'POST', body: JSON.stringify(body) });
    }
    closeUserModal();
    loadData();
  } catch (err) {
    alert('Gagal simpan: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Simpan';
  }
});

// Panggil loadData saat pertama kali dibuka
loadData();