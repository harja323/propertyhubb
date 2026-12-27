if (!requireAuth()) throw new Error('Not logged in');

const currentUser = getUser();

if (!currentUser || currentUser.role !== 'admin') {
  showToast('Akses ditolak. Hanya Admin yang bisa mengakses halaman ini.', 'error');
  setTimeout(function () {
    window.location.href = '/';
  }, 1200);
  throw new Error('Access denied: Admin only');
}

let editId = null;
let allProperties = [];

// Parse URL: ?id=X → edit mode
const urlParams = new URLSearchParams(window.location.search);
const idParam = urlParams.get('id');

if (idParam) {
  const num = Number(idParam);
  if (!isNaN(num) && num > 0) {
    editId = num;
    document.getElementById('editUserId').value = editId;
    document.getElementById('pageTitle').textContent = 'Edit User';
    document.title = 'Edit User - PropertyHub';
  }
}

// =====================================================
// HELPERS
// =====================================================
function isValidEmail(str) {
  if (!str) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str);
}

function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/[&<>'"]/g, function (tag) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag]);
  });
}

function clearAddFormFields() {
  if (editId) return;

  const form = document.getElementById('formUser');
  if (form) {
    try { form.reset(); } catch (e) {}
  }

  const nameEl = document.getElementById('userName');
  const emailEl = document.getElementById('userEmail');
  const pwdEl = document.getElementById('userPassword');
  const roleEl = document.getElementById('userRole');

  if (nameEl) nameEl.value = '';
  if (emailEl) {
    emailEl.value = '';
    emailEl.disabled = false;
  }
  if (pwdEl) {
    pwdEl.value = '';
    pwdEl.type = 'password';
  }
  if (roleEl) roleEl.value = 'owner';

  syncUserSelectLabels();
  updateLayoutForRole('owner');
}

window.togglePwd = function (inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;

  const isPassword = input.type === 'password';
  input.type = isPassword ? 'text' : 'password';

  if (btn) {
    const eyeOpen = '<svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>';
    const eyeClosed = '<svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"></path></svg>';
    btn.innerHTML = isPassword ? eyeClosed : eyeOpen;
  }
};

// =====================================================
// CUSTOM GLASS SELECT (ROLE & STATUS)
// =====================================================
const userSelectRefs = {};

function getSelectIconHTML(selectId, value) {
  if (selectId === 'userRole') {
    // Shield icon
    return '<span class="sel-icon" style="display:inline-flex;align-items:center;justify-content:center;color:#818CF8;flex-shrink:0;">' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z"/></svg>' +
      '</span>';
  }
  if (selectId === 'userStatus') {
    // Status dot
    const isActive = value === 'active';
    const dotColor = isActive ? '#22C55E' : '#FB7185';
    const glow = isActive ? '0 0 8px rgba(34,197,94,0.8)' : '0 0 8px rgba(251,113,133,0.8)';
    return '<span class="sel-icon" style="display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">' +
      '<span style="width:9px;height:9px;border-radius:999px;background:' + dotColor + ';box-shadow:' + glow + ';display:inline-block;"></span>' +
      '</span>';
  }
  return '';
}

function enhanceUserSelect(selectId) {
  const select = document.getElementById(selectId);
  if (!select || select.dataset.enhanced === '1') return;

  select.dataset.enhanced = '1';

  const parent = select.parentElement;
  const wrapper = document.createElement('div');
  wrapper.style.cssText = 'position: relative; width: 100%;';
  parent.insertBefore(wrapper, select);
  wrapper.appendChild(select);
  select.style.display = 'none';

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.style.cssText = `
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
    height: 44px;
    padding: 0 14px;
    border-radius: 12px;
    background-color: rgba(15,23,42,0.65);
    border: 1px solid rgba(255,255,255,0.11);
    color: #F8FAFC;
    font-size: 14px;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    text-align: left;
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    box-sizing: border-box;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  `;

  const leftBox = document.createElement('span');
  leftBox.style.cssText = 'display:flex;align-items:center;gap:9px;min-width:0;flex:1 1 auto;';

  const iconHolder = document.createElement('span');
  iconHolder.style.cssText = 'display:inline-flex;align-items:center;flex-shrink:0;';

  const labelSpan = document.createElement('span');
  labelSpan.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';

  leftBox.appendChild(iconHolder);
  leftBox.appendChild(labelSpan);

  const arrowSpan = document.createElement('span');
  arrowSpan.style.cssText = 'color:#94A3B8;flex-shrink:0;display:inline-flex;align-items:center;';
  arrowSpan.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';

  trigger.appendChild(leftBox);
  trigger.appendChild(arrowSpan);
  wrapper.appendChild(trigger);

  const dropdown = document.createElement('div');
  dropdown.style.cssText = `
    display: none;
    position: fixed;
    z-index: 10060;
    background: linear-gradient(165deg, rgba(30,41,59,0.92) 0%, rgba(15,23,42,0.96) 100%);
    border: 1px solid rgba(255,255,255,0.16);
    border-radius: 14px;
    padding: 6px;
    box-shadow: 0 18px 40px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.15);
    backdrop-filter: blur(30px) saturate(180%);
    -webkit-backdrop-filter: blur(30px) saturate(180%);
    color: #F8FAFC;
    font-family: 'Plus Jakarta Sans', sans-serif;
    box-sizing: border-box;
  `;
  document.body.appendChild(dropdown);

  function updateLabel() {
    const opt = select.options[select.selectedIndex];
    labelSpan.textContent = opt ? opt.textContent : '';
    iconHolder.innerHTML = getSelectIconHTML(selectId, select.value);
  }

  function closeOthers() {
    Object.values(userSelectRefs).forEach(ref => {
      if (ref && ref.dropdown) ref.dropdown.style.display = 'none';
    });
  }

  function openDropdown() {
    closeOthers();
    const rect = trigger.getBoundingClientRect();
    const width = rect.width;

    let left = rect.left;
    let top = rect.bottom + 6;
    if (left + width > window.innerWidth - 10) left = window.innerWidth - width - 10;
    const estH = Math.min(220, 16 + select.options.length * 44);
    if (top + estH > window.innerHeight - 10) top = rect.top - estH - 6;
    left = Math.max(10, left);
    top = Math.max(10, top);

    dropdown.style.width = width + 'px';
    dropdown.style.left = left + 'px';
    dropdown.style.top = top + 'px';

    dropdown.innerHTML = '';
    Array.from(select.options).forEach(opt => {
      const isSel = opt.value === select.value;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = (isSel ? '▸ ' : '') + opt.textContent;
      btn.style.cssText = `
        display: block;
        width: 100%;
        min-height: 40px;
        box-sizing: border-box;
        text-align: left;
        padding: 10px 12px;
        border-radius: 9px;
        border: none;
        background: ${isSel ? 'rgba(99,102,241,0.28)' : 'transparent'};
        color: #F8FAFC;
        font-size: 13px;
        font-weight: ${isSel ? '700' : '500'};
        cursor: pointer;
        font-family: inherit;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      `;
      btn.addEventListener('mouseenter', () => { btn.style.background = 'rgba(255,255,255,0.08)'; });
      btn.addEventListener('mouseleave', () => { btn.style.background = isSel ? 'rgba(99,102,241,0.28)' : 'transparent'; });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        select.value = opt.value;
        updateLabel();
        dropdown.style.display = 'none';
        select.dispatchEvent(new Event('change', { bubbles: true }));
      });
      dropdown.appendChild(btn);
    });

    dropdown.style.display = 'block';
  }

  trigger.addEventListener('click', function (e) {
    e.stopPropagation();
    if (dropdown.style.display === 'block') {
      dropdown.style.display = 'none';
    } else {
      openDropdown();
    }
  });

  document.addEventListener('click', function (e) {
    if (!dropdown.contains(e.target) && !trigger.contains(e.target)) {
      dropdown.style.display = 'none';
    }
  });

  window.addEventListener('resize', function () {
    dropdown.style.display = 'none';
  });

  userSelectRefs[selectId] = { trigger, dropdown, labelSpan, iconHolder, updateLabel, select };
  updateLabel();
}

function syncUserSelectLabels() {
  Object.values(userSelectRefs).forEach(ref => {
    if (ref && typeof ref.updateLabel === 'function') ref.updateLabel();
  });
}

// =====================================================
// PROPERTY CHECKBOXES
// =====================================================
function updatePropertyCountBadge() {
  const badge = document.getElementById('propertyCountBadge');
  if (!badge) return;

  const total = allProperties.length;
  const checked = document.querySelectorAll('#propertyCheckboxes input[type="checkbox"]:checked').length;

  if (total === 0) {
    badge.textContent = '0 properti';
  } else {
    badge.textContent = checked + ' / ' + total + ' dipilih';
  }
}

function renderPropertyCheckboxes(assignedProperties) {
  assignedProperties = assignedProperties || [];
  const container = document.getElementById('propertyCheckboxes');
  const assignedIds = assignedProperties.map(function (p) { return Number(p.id); });

  if (allProperties.length === 0) {
    container.innerHTML = '<p class="prop-empty">Belum ada properti di database.</p>';
    updatePropertyCountBadge();
    return;
  }

  container.innerHTML = allProperties.map(function (p) {
    const isChecked = assignedIds.includes(Number(p.id)) ? 'checked' : '';
    const safeName = escapeHTML(p.name || '-');

    return `
      <label class="prop-checkbox-label" title="${safeName}">
        <input type="checkbox" value="${p.id}" ${isChecked}>
        <span class="prop-check-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 13l4 4L19 7"/>
          </svg>
        </span>
        <span class="prop-name">${safeName}</span>
      </label>
    `;
  }).join('');

  updatePropertyCountBadge();
}

function clearPropertyCheckboxes() {
  document.querySelectorAll('#propertyCheckboxes input[type="checkbox"]').forEach(function (cb) {
    cb.checked = false;
  });
  updatePropertyCountBadge();
}

// =====================================================
// ROLE CHANGE → toggle property container
// =====================================================
function updateLayoutForRole(role) {
  const grid = document.querySelector('.form-grid');
  const propContainer = document.getElementById('propertyContainer');

  if (!grid || !propContainer) return;

  if (role === 'admin') {
    propContainer.classList.add('hidden');
    grid.classList.add('single-col');
    clearPropertyCheckboxes();
  } else {
    propContainer.classList.remove('hidden');
    grid.classList.remove('single-col');
  }
}

document.getElementById('userRole').addEventListener('change', function () {
  updateLayoutForRole(this.value);
});

// =====================================================
// LOADING STATE
// =====================================================
function setFormLoading(isLoading) {
  const form = document.getElementById('formUser');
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

// =====================================================
// LOAD PROPERTIES
// =====================================================
async function loadProperties() {
  try {
    const res = await apiFetch('/api/properties');
    allProperties = res.data || [];
  } catch (err) {
    console.error(err);
    showToast('Gagal memuat properti: ' + err.message, 'error');
    allProperties = [];
  }
}

// =====================================================
// LOAD USER (EDIT MODE)
// =====================================================
async function loadUser() {
  if (!editId) return;

  try {
    const res = await apiFetch('/api/users');
    const users = res.data || [];
    const u = users.find(function (x) { return Number(x.id) === editId; });

    if (!u) {
      showToast('User tidak ditemukan.', 'error');
      setTimeout(function () { window.location.href = '/users'; }, 1200);
      return;
    }

    document.getElementById('userName').value = u.fullName || '';
    document.getElementById('userEmail').value = u.email || '';
    document.getElementById('userEmail').disabled = false;
    document.getElementById('userRole').value = u.role;
    document.getElementById('userStatus').value = u.status || 'active';

    document.getElementById('passwordContainer').classList.add('hidden');
    document.getElementById('userPassword').required = false;
    document.getElementById('statusContainer').classList.remove('hidden');

    syncUserSelectLabels();

    if (u.role === 'admin') {
      renderPropertyCheckboxes([]);
      updateLayoutForRole('admin');
    } else {
      renderPropertyCheckboxes(u.properties || []);
      updateLayoutForRole('owner');
    }
  } catch (err) {
    showToast('Gagal memuat data user: ' + err.message, 'error');
    setTimeout(function () { window.location.href = '/users'; }, 1200);
  }
}

// =====================================================
// SUBMIT
// =====================================================
document.getElementById('formUser').addEventListener('submit', async function (e) {
  e.preventDefault();

  if (!currentUser || currentUser.role !== 'admin') {
    showToast('Akses ditolak.', 'error');
    return;
  }

  const btn = this.querySelector('button[type="submit"]');
  if (!btn || btn.disabled) return;

  const editIdVal = document.getElementById('editUserId').value;
  const selectedRole = document.getElementById('userRole').value;

  const emailVal = document.getElementById('userEmail').value.trim();
  const fullNameVal = document.getElementById('userName').value.trim();

  if (!fullNameVal) {
    showToast('Nama lengkap wajib diisi!', 'error');
    document.getElementById('userName').focus();
    return;
  }

  if (!emailVal) {
    showToast('Email wajib diisi!', 'error');
    document.getElementById('userEmail').focus();
    return;
  }

  if (!isValidEmail(emailVal)) {
    showToast('Format email tidak valid.', 'error');
    document.getElementById('userEmail').focus();
    return;
  }

  const checkedProps = Array.from(
    document.querySelectorAll('#propertyCheckboxes input[type="checkbox"]:checked')
  ).map(function (cb) { return Number(cb.value); });

  const propertyIds = selectedRole === 'owner' ? checkedProps : [];

  const originalText = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    if (editIdVal) {
      const body = {
        fullName: fullNameVal,
        email: emailVal,
        role: selectedRole,
        status: document.getElementById('userStatus').value,
        propertyIds: propertyIds
      };

      await apiFetch('/api/users/' + editIdVal, {
        method: 'PATCH',
        body: JSON.stringify(body)
      });

      try {
        const storedUser = JSON.parse(localStorage.getItem('user') || 'null');
        if (storedUser && Number(storedUser.id) === Number(editIdVal)) {
          storedUser.email = emailVal;
          storedUser.fullName = fullNameVal;
          localStorage.setItem('user', JSON.stringify(storedUser));
        }
      } catch (e) {}

      sessionStorage.setItem('user-form-toast', JSON.stringify({
        message: 'Data user berhasil diperbarui.',
        type: 'success'
      }));

    } else {
      const password = document.getElementById('userPassword').value;

      if (!password || password.length < 6) {
        showToast('Password minimal 6 karakter.', 'error');
        btn.disabled = false;
        btn.textContent = originalText;
        return;
      }

      const body = {
        fullName: fullNameVal,
        email: emailVal,
        password: password,
        role: selectedRole,
        propertyIds: propertyIds
      };

      await apiFetch('/api/users', {
        method: 'POST',
        body: JSON.stringify(body)
      });

      sessionStorage.setItem('user-form-toast', JSON.stringify({
        message: 'Data user berhasil ditambahkan.',
        type: 'success'
      }));
    }

    window.location.replace('/users');

  } catch (err) {
    console.error('Gagal simpan user:', err);
    showToast('Gagal simpan: ' + err.message, 'error');
    btn.disabled = false;
    btn.textContent = originalText;
  }
});

// =====================================================
// INIT
// =====================================================
(async function init() {
  enhanceUserSelect('userRole');
  enhanceUserSelect('userStatus');

  setFormLoading(true);
  await loadProperties();

  const propBox = document.getElementById('propertyCheckboxes');
  if (propBox) {
    propBox.addEventListener('change', updatePropertyCountBadge);
  }

  if (editId) {
    await loadUser();
  } else {
    document.getElementById('passwordContainer').classList.remove('hidden');
    document.getElementById('userPassword').required = true;
    document.getElementById('statusContainer').classList.add('hidden');

    renderPropertyCheckboxes([]);
    clearAddFormFields();

    requestAnimationFrame(clearAddFormFields);
    setTimeout(clearAddFormFields, 150);
    setTimeout(clearAddFormFields, 500);
  }

  setFormLoading(false);
})();