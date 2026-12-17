
if (!requireAuth()) throw new Error('Not logged in');

const user = getUser();

// ==============================
// CUSTOM TOAST NOTIFICATION
// ==============================

function showToast(message, type = 'success') {
  let container = document.getElementById('toastContainer');

  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'fixed top-5 right-5 z-[9999] flex flex-col gap-3';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');

  const styles = {
    success: {
      icon: '✓',
      color: '#22c55e',
      title: 'Berhasil'
    },
    error: {
      icon: '!',
      color: '#ef4444',
      title: 'Terjadi Kesalahan'
    },
    info: {
      icon: 'i',
      color: '#3b82f6',
      title: 'Informasi'
    }
  };

  const config = styles[type] || styles.info;

  toast.style.cssText = `
    display:flex;
    align-items:center;
    gap:12px;
    min-width:300px;
    max-width:380px;
    padding:16px;
    background:#111827;
    border:1px solid #374151;
    border-left:4px solid ${config.color};
    border-radius:12px;
    color:white;
    box-shadow:0 12px 35px rgba(0,0,0,.35);
    animation:toastSlideIn .3s ease;
  `;

  const icon = document.createElement('div');
  icon.textContent = config.icon;
  icon.style.cssText = `
    width:30px;
    height:30px;
    flex-shrink:0;
    display:flex;
    align-items:center;
    justify-content:center;
    border-radius:50%;
    background:${config.color}22;
    color:${config.color};
    font-weight:800;
    font-size:17px;
  `;

  const content = document.createElement('div');
  content.style.cssText = 'flex:1;min-width:0;';

  const title = document.createElement('div');
  title.textContent = config.title;
  title.style.cssText = 'font-size:13px;font-weight:700;margin-bottom:3px;';

  const description = document.createElement('div');
  description.textContent = message;
  description.style.cssText = 'font-size:12px;color:#9ca3af;line-height:1.5;';

  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '×';
  close.style.cssText = `
    color:#9ca3af;
    font-size:21px;
    padding:0 3px;
    cursor:pointer;
    background:transparent;
    border:0;
  `;

  content.append(title, description);
  toast.append(icon, content, close);
  container.appendChild(toast);

  let timer = setTimeout(removeToast, 3500);

  function removeToast() {
    clearTimeout(timer);

    if (!toast.isConnected) return;

    toast.style.animation = 'toastSlideOut .2s ease forwards';
    setTimeout(() => toast.remove(), 200);
  }

  close.addEventListener('click', removeToast);
}

// ==============================
// TOAST ANIMATION
// ==============================

(function () {
  if (document.getElementById('toastAnimationStyle')) return;

  const style = document.createElement('style');
  style.id = 'toastAnimationStyle';
  style.textContent = `
    @keyframes toastSlideIn {
      from { opacity:0; transform:translateX(25px); }
      to { opacity:1; transform:translateX(0); }
    }

    @keyframes toastSlideOut {
      to { opacity:0; transform:translateX(25px); }
    }
  `;

  document.head.appendChild(style);
})();

// ==============================
// ADMIN ACCESS
// ==============================

if (user?.role !== 'admin') {
  showToast(
    'Akses ditolak. Hanya Admin yang bisa mengakses halaman ini.',
    'error'
  );

  setTimeout(() => {
    window.location.href = '/';
  }, 1200);
}

let allUsers = [];
let allProperties = [];

// ==============================
// LOAD DATA
// ==============================

async function loadData() {
  if (getUser()?.role !== 'admin') return;

  try {
    const resUsers = await apiFetch('/api/users');
    allUsers = resUsers.data || [];

    const resProps = await apiFetch('/api/properties');
    allProperties = resProps.data || [];

    renderTable();
  } catch (err) {
    console.error(err);
    showToast('Gagal memuat data: ' + err.message, 'error');
  }
}

// ==============================
// RENDER USER TABLE
// ==============================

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

// ==============================
// PROPERTY CHECKBOXES
// ==============================

function renderPropertyCheckboxes(assignedProperties = []) {
  const container = document.getElementById('propertyCheckboxes');
  const assignedIds = assignedProperties.map(p => Number(p.id));

  if (allProperties.length === 0) {
    container.innerHTML = '<p class="text-xs text-gray-500">Belum ada properti di database.</p>';
    return;
  }

  container.innerHTML = allProperties.map(p => {
    const isChecked = assignedIds.includes(Number(p.id)) ? 'checked' : '';

    return `
      <label class="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
        <input type="checkbox" value="${p.id}" ${isChecked} class="w-4 h-4 rounded border-gray-500 text-indigo-600 focus:ring-indigo-500 bg-[#0F172A]">
        ${p.name}
      </label>
    `;
  }).join('');
}

// ==============================
// ROLE CHANGE
// ==============================

document.getElementById('userRole').addEventListener('change', function () {
  const propertyContainer = document.getElementById('propertyContainer');

  if (this.value === 'admin') {
    propertyContainer.classList.add('hidden');

    document.querySelectorAll(
      '#propertyCheckboxes input[type="checkbox"]'
    ).forEach(cb => {
      cb.checked = false;
    });
  } else {
    propertyContainer.classList.remove('hidden');
  }
});

// ==============================
// ADD USER
// ==============================

window.openAddUser = function () {
  if (getUser()?.role !== 'admin') {
    return showToast('Akses ditolak.', 'error');
  }

  document.getElementById('formUser').reset();
  document.getElementById('editUserId').value = '';
  document.getElementById('userEmail').disabled = false;

  document.getElementById('userModalTitle').textContent = 'Tambah Staff Baru';
  document.getElementById('passwordContainer').classList.remove('hidden');
  document.getElementById('statusContainer').classList.add('hidden');
  document.getElementById('userPassword').required = true;

  const selectedRole = document.getElementById('userRole').value;

  if (selectedRole === 'admin') {
    document.getElementById('propertyContainer').classList.add('hidden');
  } else {
    document.getElementById('propertyContainer').classList.remove('hidden');
  }

  renderPropertyCheckboxes([]);

  const modal = document.getElementById('modalUser');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
};

// ==============================
// EDIT USER
// ==============================

window.openEditUser = function (id) {
  if (getUser()?.role !== 'admin') {
    return showToast('Akses ditolak.', 'error');
  }

  const u = allUsers.find(function (x) {
    return Number(x.id) === Number(id);
  });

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

  if (u.role === 'admin') {
    document.getElementById('propertyContainer').classList.add('hidden');
    renderPropertyCheckboxes([]);
  } else {
    document.getElementById('propertyContainer').classList.remove('hidden');
    renderPropertyCheckboxes(u.properties || []);
  }

  const modal = document.getElementById('modalUser');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
};

// ==============================
// CLOSE MODAL
// ==============================

window.closeUserModal = function () {
  document.getElementById('userEmail').disabled = false;

  const modal = document.getElementById('modalUser');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
};

// ==============================
// DELETE USER
// ==============================

window.deleteUser = async function (id) {
  if (getUser()?.role !== 'admin') {
    return showToast('Akses ditolak.', 'error');
  }

  if (!confirm('Yakin ingin menghapus staff ini secara permanen?')) return;

  try {
    await apiFetch('/api/users/' + id, {
      method: 'DELETE'
    });

    await loadData();
    showToast('Data user berhasil dihapus.', 'success');
  } catch (err) {
    showToast('Gagal hapus: ' + err.message, 'error');
  }
};

// ==============================
// SUBMIT USER FORM
// ==============================

document.getElementById('formUser').addEventListener('submit', async function (e) {
  e.preventDefault();

  if (getUser()?.role !== 'admin') {
    showToast('Akses ditolak.', 'error');
    return;
  }

  const btn = this.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  const editId = document.getElementById('editUserId').value;
  const selectedRole = document.getElementById('userRole').value;

  const checkedProps = Array.from(
    document.querySelectorAll('#propertyCheckboxes input[type="checkbox"]:checked')
  ).map(cb => Number(cb.value));

  // Hanya Owner yang boleh menerima penugasan properti
  const propertyIds = selectedRole === 'owner' ? checkedProps : [];

  try {
    if (editId) {
      const body = {
        fullName: document.getElementById('userName').value,
        role: selectedRole,
        status: document.getElementById('userStatus').value,
        propertyIds: propertyIds
      };

      await apiFetch('/api/users/' + editId, {
        method: 'PATCH',
        body: JSON.stringify(body)
      });
    } else {
      const body = {
        fullName: document.getElementById('userName').value,
        email: document.getElementById('userEmail').value,
        password: document.getElementById('userPassword').value,
        role: selectedRole,
        propertyIds: propertyIds
      };

      await apiFetch('/api/users', {
        method: 'POST',
        body: JSON.stringify(body)
      });
    }

    closeUserModal();
    await loadData();

    showToast('Data user berhasil disimpan.', 'success');
  } catch (err) {
    showToast('Gagal simpan: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Simpan';
  }
});

// ==============================
// INITIAL LOAD
// ==============================

loadData();
