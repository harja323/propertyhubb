if (!requireAuth()) throw new Error('Not logged in');

const user = getUser();

if (user?.role !== 'admin') {
  showToast('Akses ditolak. Hanya Admin yang bisa mengakses halaman ini.', 'error');
  setTimeout(() => { window.location.href = '/'; }, 1200);
}

let allUsers = [];

// ==============================
// PAGINATION USER
// ==============================

let userPage = 1;
let userPerPage = 12;

function updateUserPerPage() {
  userPerPage = window.innerWidth <= 768 ? 5 : 12;
}
updateUserPerPage();

window.addEventListener('resize', function () {
  const oldPerPage = userPerPage;
  updateUserPerPage();
  if (oldPerPage !== userPerPage) {
    userPage = 1;
    renderTable();
  }
});

// ==============================
// CSS PAGINATION + GLASS + AUTOFILL
// ==============================

if (!document.getElementById('user-pagination-css')) {
  const style = document.createElement('style');
  style.id = 'user-pagination-css';
  style.innerHTML = `
    main {
      position: relative !important;
      padding-bottom: 85px !important;
    }

    #userPaginationContainer {
      position: absolute !important;
      bottom: 15px !important;
      right: 40px !important;
      display: flex !important;
      justify-content: flex-end !important;
      align-items: center !important;
      gap: 4px !important;
      margin: 0 !important;
      padding: 0 !important;
      z-index: 40 !important;
      background: transparent !important;
      border: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      box-shadow: none !important;
    }

    #userPaginationContainer button {
      pointer-events: auto !important;
      cursor: pointer !important;
      background: transparent !important;
      border: none !important;
    }

    input:-webkit-autofill,
    input:-webkit-autofill:hover,
    input:-webkit-autofill:focus,
    input:-webkit-autofill:active,
    input:autofill {
      -webkit-box-shadow: 0 0 0 1000px #0F172A inset !important;
      box-shadow: 0 0 0 1000px #0F172A inset !important;
      -webkit-text-fill-color: #F8FAFC !important;
      color: #F8FAFC !important;
      caret-color: #F8FAFC !important;
      transition: background-color 99999s ease-in-out 0s !important;
    }

    @keyframes confirmFadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes confirmPopIn {
      from { opacity: 0; transform: translateY(8px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    /* iOS LIQUID GLASS THEME — USERS */
    .glass-card {
      background-color: transparent !important;
      background-image: linear-gradient(
        160deg,
        rgba(255,255,255,0.10) 0%,
        rgba(255,255,255,0.03) 50%,
        rgba(255,255,255,0.06) 100%
      ) !important;
      backdrop-filter: blur(40px) saturate(190%) !important;
      -webkit-backdrop-filter: blur(40px) saturate(190%) !important;
      border: 1px solid rgba(255,255,255,0.14) !important;
      border-radius: 24px !important;
      box-shadow:
        inset 0 1px 0 rgba(255,255,255,0.22),
        inset 0 -1px 0 rgba(0,0,0,0.55),
        0 20px 50px rgba(0,0,0,0.60),
        0 8px 20px rgba(0,0,0,0.45) !important;
    }

    .glass-card thead tr th {
      background-color: transparent !important;
      border-bottom: 1px solid rgba(255,255,255,0.08) !important;
      color: rgba(148,163,184,1) !important;
    }

    .glass-card tbody tr {
      background-color: transparent !important;
      border-bottom-color: rgba(255,255,255,0.06) !important;
    }

    .glass-card tbody tr:hover {
      background-color: rgba(255,255,255,0.05) !important;
    }

    .glass-card tbody tr td {
      border-bottom-color: rgba(255,255,255,0.06) !important;
    }

    /* CARD VIEW — 4 kolom × 3 baris di PC, 1 kolom di HP */
    #userTableWrap { display: none !important; }
    #userCardList { display: block !important; }

    @media (min-width: 769px) {
      #userCardList {
        display: grid !important;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 12px;
        align-items: start;
      }
      #userCardList .user-card {
        margin-bottom: 0 !important;
      }
    }

    .user-card {
      background-image: linear-gradient(
        160deg,
        rgba(255,255,255,0.10) 0%,
        rgba(255,255,255,0.03) 50%,
        rgba(255,255,255,0.06) 100%
      );
      backdrop-filter: blur(40px) saturate(190%);
      -webkit-backdrop-filter: blur(40px) saturate(190%);
      border: 1px solid rgba(255,255,255,0.14);
      border-radius: 20px;
      box-shadow:
        inset 0 1px 0 rgba(255,255,255,0.22),
        inset 0 -1px 0 rgba(0,0,0,0.55),
        0 20px 50px rgba(0,0,0,0.60);
      padding: 14px;
      margin-bottom: 12px;
    }
    .user-card:last-child { margin-bottom: 0; }

    .user-card-field {
      display: grid;
      grid-template-columns: 100px 1fr;
      gap: 10px;
      align-items: center;
      padding: 6px 0;
    }

    .user-card-field + .user-card-field {
      border-top: 1px solid rgba(255,255,255,0.05);
    }

    .user-card-label {
      font-size: 11px;
      font-weight: 700;
      color: #94A3B8;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      line-height: 1.3;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .user-card-value {
      min-width: 0;
      font-size: 13px;
      font-weight: 600;
      color: #F8FAFC;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .user-card-role {
      display: inline-block;
      justify-self: start;
      font-size: 13px;
      font-weight: 700;
      color: #A5B4FC;
      white-space: nowrap;
    }
    .user-card-role.owner { color: #CBD5E1; }

    .user-card-status-badge {
      display: inline-block;
      justify-self: start;
      font-size: 13px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    .user-card-status-badge.active { color: #4ADE80; }
    .user-card-status-badge.inactive { color: #FB7185; }

    .user-card-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      border-top: 1px solid rgba(255,255,255,0.05);
      margin-top: 6px;
      padding-top: 10px;
    }

    .user-card-action {
      flex: 0 0 auto;
      padding: 5px 10px;
      border-radius: 8px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      border: 1px solid;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 3px;
      font-family: inherit;
      white-space: nowrap;
      line-height: 1;
    }

    .user-card-action.edit {
      background: rgba(148,163,184,0.10);
      border-color: rgba(148,163,184,0.22);
      color: #CBD5E1;
    }
    .user-card-action.delete {
      background: rgba(244,63,94,0.14);
      border-color: rgba(251,113,133,0.28);
      color: #FB7185;
    }

    @media (max-width: 768px) {
      main { padding-bottom: 70px !important; }
      #userPaginationContainer {
        right: 20px !important;
        bottom: 15px !important;
        z-index: 40 !important;
      }
    }
  `;
  document.head.appendChild(style);
}

// ==============================
// CUSTOM CONFIRM MODAL
// ==============================

function customConfirm(message, options = {}) {
  return new Promise(function (resolve) {
    const title = options.title || 'Konfirmasi';
    const confirmText = options.confirmText || 'Ya, Lanjutkan';
    const cancelText = options.cancelText || 'Batal';
    const confirmColor = options.confirmColor || '#ef4444';

    const overlay = document.createElement('div');
    overlay.id = 'customConfirmOverlay';
    overlay.style.cssText = `
      position: fixed; inset: 0; z-index: 10020;
      display: flex; align-items: center; justify-content: center;
      padding: 16px; background: rgba(0, 0, 0, 0.65);
      backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
      animation: confirmFadeIn 0.18s ease;
    `;

    const modal = document.createElement('div');
    modal.style.cssText = `
      width: 100%; max-width: 380px;
      background: #1E293B; border: 1px solid #334155;
      border-radius: 16px; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
      padding: 22px; box-sizing: border-box;
      animation: confirmPopIn 0.2s ease;
      font-family: 'Plus Jakarta Sans', sans-serif; color: #F8FAFC;
    `;

    modal.innerHTML = `
      <div style="display:flex; align-items:center; gap:12px; margin-bottom:12px;">
        <div style="
          width: 38px; height: 38px; border-radius: 10px;
          background: ${confirmColor}1f; color: ${confirmColor};
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0; font-weight: 800; font-size: 18px;
        ">!</div>
        <div style="font-size: 16px; font-weight: 800; color: #F8FAFC;">
          ${title}
        </div>
      </div>
      <div style="font-size: 13px; line-height: 1.6; color: #94A3B8; margin-bottom: 20px; word-break: break-word;">
        ${message}
      </div>
      <div style="display:flex; justify-content:flex-end; gap:10px;">
        <button type="button" id="confirmCancelBtn" style="
          padding: 10px 16px; border-radius: 10px;
          border: 1px solid #475569; background: transparent;
          color: #CBD5E1; font-size: 13px; font-weight: 700;
          cursor: pointer; font-family: inherit;
        ">${cancelText}</button>
        <button type="button" id="confirmOkBtn" style="
          padding: 10px 16px; border-radius: 10px; border: none;
          background: ${confirmColor}; color: #FFFFFF;
          font-size: 13px; font-weight: 700; cursor: pointer; font-family: inherit;
        ">${confirmText}</button>
      </div>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    const cancelBtn = modal.querySelector('#confirmCancelBtn');
    const okBtn = modal.querySelector('#confirmOkBtn');

    function cleanup(result) {
      document.removeEventListener('keydown', onKeyDown);
      overlay.remove();
      resolve(result);
    }
    function onKeyDown(e) {
      if (e.key === 'Escape') cleanup(false);
      if (e.key === 'Enter') cleanup(true);
    }

    cancelBtn.addEventListener('click', function () { cleanup(false); });
    okBtn.addEventListener('click', function () { cleanup(true); });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) cleanup(false); });
    document.addEventListener('keydown', onKeyDown);
    setTimeout(function () { okBtn.focus(); }, 30);
  });
}

// ==============================
// LOAD DATA
// ==============================

async function loadData() {
  if (getUser()?.role !== 'admin') return;

  try {
    const resUsers = await apiFetch('/api/users');
    allUsers = resUsers.data || [];
    renderTable();
  } catch (err) {
    console.error(err);
    showToast('Gagal memuat data: ' + err.message, 'error');

    const cardList = document.getElementById('userCardList');
    if (cardList) {
      cardList.innerHTML =
        '<div class="text-center py-8 text-red-400 font-semibold">Gagal memuat data.</div>';
    }
  }
}

// ==============================
// RENDER USER TABLE + CARDS
// ==============================

function renderTable() {
  const tbody = document.getElementById('userTableBody');
  const cardList = document.getElementById('userCardList');

  if (allUsers.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center py-8 text-gray-400 font-semibold">Belum ada data staff.</td></tr>';
    if (cardList) {
      cardList.innerHTML = '<div class="text-center py-8 text-gray-400 font-semibold">Belum ada data staff.</div>';
    }
    renderUserPagination(1);
    return;
  }

  const totalPages = Math.max(1, Math.ceil(allUsers.length / userPerPage));

  if (userPage > totalPages) userPage = totalPages;
  if (userPage < 1) userPage = 1;

  const start = (userPage - 1) * userPerPage;
  const pageUsers = allUsers.slice(start, start + userPerPage);

  tbody.innerHTML = pageUsers.map(function (u) {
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
            '<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>' +
          '</button>' +
          '<button onclick="deleteUser(' + u.id + ')" class="p-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg transition" title="Hapus">' +
            '<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>' +
          '</button>' +
        '</div>' +
      '</td>' +
    '</tr>';
  }).join('');

  if (cardList) {
    cardList.innerHTML = pageUsers.map(function (u) {
      const isActive = u.status === 'active';
      const isAdminRole = u.role === 'admin';
      const roleLabel = isAdminRole ? 'Admin' : 'Owner';
      const roleClass = isAdminRole ? 'user-card-role' : 'user-card-role owner';
      const statusLabel = isActive ? 'Aktif' : 'Nonaktif';
      const statusClass = isActive ? 'user-card-status-badge active' : 'user-card-status-badge inactive';

      return '<div class="user-card">' +
        '<div class="user-card-field">' +
          '<span class="user-card-label">Nama Lengkap</span>' +
          '<span class="user-card-value">' + u.fullName + '</span>' +
        '</div>' +
        '<div class="user-card-field">' +
          '<span class="user-card-label">Email</span>' +
          '<span class="user-card-value">' + u.email + '</span>' +
        '</div>' +
        '<div class="user-card-field">' +
          '<span class="user-card-label">Role</span>' +
          '<span class="' + roleClass + '">' + roleLabel + '</span>' +
        '</div>' +
        '<div class="user-card-field">' +
          '<span class="user-card-label">Status</span>' +
          '<span class="' + statusClass + '">' + statusLabel + '</span>' +
        '</div>' +
        '<div class="user-card-actions">' +
          '<button onclick="openEditUser(' + u.id + ')" class="user-card-action edit">' +
            '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>' +
            '<span>Edit</span>' +
          '</button>' +
          '<button onclick="deleteUser(' + u.id + ')" class="user-card-action delete">' +
            '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>' +
            '<span>Hapus</span>' +
          '</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  renderUserPagination(totalPages);
}

// ==============================
// PAGINATION
// ==============================

function renderUserPagination(totalPages) {
  const mainEl = document.querySelector('main') || document.body;
  let container = document.getElementById('userPaginationContainer');

  if (!container) {
    container = document.createElement('div');
    container.id = 'userPaginationContainer';
    mainEl.appendChild(container);
  } else if (container.parentNode !== mainEl) {
    mainEl.appendChild(container);
  }

  const pages = Math.max(1, Number(totalPages) || 1);
  let html = '';

  const btnBase =
    'background:transparent; border:none; font-family:inherit; font-size:12px; ' +
    'line-height:1; padding:4px 6px; cursor:pointer;';

  const prevDisabled = userPage <= 1;
  html += '<button type="button" onclick="changeUserPage(' + (userPage - 1) + ')" ' +
    (prevDisabled ? 'disabled' : '') +
    ' style="' + btnBase +
    'color:' + (prevDisabled ? '#64748b' : '#94a3b8') + '; ' +
    'opacity:' + (prevDisabled ? '0.4' : '1') + '; ' +
    'cursor:' + (prevDisabled ? 'not-allowed' : 'pointer') + ';">Prev</button>';

  const maxVisible = 3;
  let startPage = Math.max(1, userPage - 1);
  let endPage = Math.min(pages, startPage + maxVisible - 1);
  if (endPage - startPage + 1 < maxVisible) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  for (let i = startPage; i <= endPage; i++) {
    const isActive = userPage === i;
    html += '<button type="button" onclick="changeUserPage(' + i + ')" ' +
      'style="' + btnBase +
      'min-width:22px; text-align:center; ' +
      'color:' + (isActive ? '#60a5fa' : '#94a3b8') + '; ' +
      'font-weight:' + (isActive ? '700' : '600') + ';">' + i + '</button>';
  }

  const nextDisabled = userPage >= pages;
  html += '<button type="button" onclick="changeUserPage(' + (userPage + 1) + ')" ' +
    (nextDisabled ? 'disabled' : '') +
    ' style="' + btnBase +
    'color:' + (nextDisabled ? '#64748b' : '#94a3b8') + '; ' +
    'opacity:' + (nextDisabled ? '0.4' : '1') + '; ' +
    'cursor:' + (nextDisabled ? 'not-allowed' : 'pointer') + ';">Next</button>';

  container.innerHTML = html;
}

window.changeUserPage = function (page) {
  userPage = page;
  renderTable();
};

// ==============================
// NAVIGATE TO FORM
// ==============================

window.openAddUser = function () {
  if (getUser()?.role !== 'admin') {
    return showToast('Akses ditolak.', 'error');
  }
  window.location.href = '/user-form';
};

window.openEditUser = function (id) {
  if (getUser()?.role !== 'admin') {
    return showToast('Akses ditolak.', 'error');
  }
  window.location.href = '/user-form?id=' + encodeURIComponent(id);
};

// ==============================
// DELETE USER
// ==============================

window.deleteUser = async function (id) {
  if (getUser()?.role !== 'admin') {
    return showToast('Akses ditolak.', 'error');
  }

  const target = allUsers.find(function (u) {
    return Number(u.id) === Number(id);
  });

  const nameLabel = target?.fullName ? ' (' + target.fullName + ')' : '';

  const ok = await customConfirm(
    'Yakin ingin menghapus user' + nameLabel + ' secara permanen? Tindakan ini tidak bisa dibatalkan.',
    {
      title: 'Hapus User',
      confirmText: 'Ya, Hapus',
      cancelText: 'Batal',
      confirmColor: '#ef4444'
    }
  );

  if (!ok) return;

  try {
    await apiFetch('/api/users/' + id, { method: 'DELETE' });
    await loadData();
    showToast('Data user berhasil dihapus.', 'success');
  } catch (err) {
    showToast('Gagal hapus: ' + err.message, 'error');
  }
};

// ==============================
// INIT
// ==============================

document.addEventListener('DOMContentLoaded', function () {
  // Toast dari redirect user-form
  const pending = sessionStorage.getItem('user-form-toast');
  if (pending) {
    sessionStorage.removeItem('user-form-toast');
    try {
      const data = JSON.parse(pending);
      showToast(data.message, data.type || 'success');
    } catch (e) {}
  }

  loadData();
});