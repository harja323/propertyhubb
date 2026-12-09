(function () {
  const path = window.location.pathname;
  const isActive = (p) => (path === p || (p === '/' && path === '/index.html')) ? 'text-white bg-white/15' : 'text-gray-400 hover:text-white hover:bg-white/5';

  let user = null;
  try { user = JSON.parse(localStorage.getItem('user') || 'null'); } catch (e) {}
  if (!user) return;

  const name = user.fullName || user.email || 'Admin';
  const initial = name.charAt(0).toUpperCase();
  const email = user.email || '';
  const isAdmin = user.role === 'admin';

  // HEADER
  const headerHtml = `
  <header class="bg-[#0F172A]/90 backdrop-blur-md border-b border-white/5 sticky top-0 z-30">
    <div class="w-full px-6 lg:px-10 py-3 flex items-center justify-between">
      <div class="flex items-center gap-3">
        <button id="mobileMenuBtn" class="md:hidden text-gray-300 hover:text-white p-2 -ml-2 rounded-lg hover:bg-white/5 transition">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
        </button>
        
        <a href="/" class="flex items-center gap-2 md:gap-3">
          <img src="/images/logo.png" alt="Logo" class="w-9 h-9 md:w-14 md:h-14 lg:w-16 lg:h-16 object-contain">
          <span class="font-extrabold text-xl tracking-tight text-white">PropertyHub</span>
        </a>

        <nav class="hidden md:flex items-center gap-1 ml-6 bg-white/5 p-1 rounded-full border border-white/5">
          <a href="/" class="px-4 py-1.5 text-sm font-semibold rounded-full transition ${isActive('/')}">Dashboard</a>
          <a href="/calendar.html" class="px-4 py-1.5 text-sm font-semibold rounded-full transition ${isActive('/calendar.html')}">Availability Kalender</a>
          <a href="/upcoming.html" class="px-4 py-1.5 text-sm font-semibold rounded-full transition ${isActive('/upcoming.html')}">Upcoming Guest</a>
          <a href="/checkin.html" class="px-4 py-1.5 text-sm font-semibold rounded-full transition ${isActive('/checkin.html')}">All Booking</a>
          <a href="/properties.html" class="px-4 py-1.5 text-sm font-semibold rounded-full transition ${isActive('/properties.html')}">Property</a>
          <a href="/reports.html" class="px-4 py-1.5 text-sm font-semibold rounded-full transition ${isActive('/reports.html')}">Laporan</a>
          ${isAdmin ? `<a href="/units.html" class="px-4 py-1.5 text-sm font-semibold rounded-full transition ${isActive('/units.html')}">Unit & iCal</a>` : ''}
          ${isAdmin ? `<a href="/users.html" class="px-4 py-1.5 text-sm font-semibold rounded-full transition ${isActive('/users.html')}">Manajemen Akses</a>` : ''}
        </nav>
      </div>
      <div class="relative flex items-center">
        <button id="userMenuBtn" class="flex items-center gap-2 px-2 py-1.5 rounded-full hover:bg-white/10 transition border border-transparent hover:border-white/10">
          <div class="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center text-sm font-extrabold shadow-lg">${initial}</div>
          <span class="text-sm font-bold text-gray-200 hidden sm:inline">${name}</span>
        </button>
        <div id="userDropdown" class="hidden absolute right-0 top-full mt-2 w-56 bg-[#1E293B] rounded-2xl shadow-2xl border border-white/10 overflow-hidden z-[60]">
          <div class="px-4 py-3 border-b border-white/10">
            <div class="text-sm font-bold text-white truncate">${name}</div>
            <div class="text-xs text-gray-400 truncate">${email}</div>
          </div>
          ${isAdmin ? `<button onclick="openChangeEmail()" class="w-full text-left px-4 py-2.5 text-sm font-semibold text-gray-300 hover:bg-white/5 transition">✉️ Ubah Email</button>` : ''}
          ${isAdmin ? `<button onclick="openChangePwd()" class="w-full text-left px-4 py-2.5 text-sm font-semibold text-gray-300 hover:bg-white/5 transition">🔑 Ganti Password</button>` : ''}
          <button onclick="doLogout()" class="w-full text-left px-4 py-2.5 text-sm font-semibold text-red-400 hover:bg-red-500/10 transition border-t border-white/10">🚪 Logout</button>
        </div>
      </div>
    </div>
  </header>
  `;

  // MENU GESER (MOBILE)
  const drawerHtml = `
  <div id="mobileMenuOverlay" class="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] hidden opacity-0 transition-opacity duration-300">
    <div id="mobileDrawer" class="fixed top-0 left-0 w-64 h-full bg-[#0F172A] border-r border-white/10 transform -translate-x-full transition-transform duration-300 flex flex-col shadow-2xl">
      <div class="p-4 flex items-center justify-between border-b border-white/10">
        <span class="font-extrabold text-lg text-white">Menu Utama</span>
        <button id="closeMobileMenuBtn" class="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/5">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
        </button>
      </div>
      <nav class="flex-1 p-4 space-y-2 overflow-y-auto">
        <a href="/" class="block px-4 py-3 text-sm font-bold rounded-xl transition ${isActive('/')}">Dashboard</a>
        <a href="/calendar.html" class="block px-4 py-3 text-sm font-bold rounded-xl transition ${isActive('/calendar.html')}">Availability Kalender</a>
        <a href="/upcoming.html" class="block px-4 py-3 text-sm font-bold rounded-xl transition ${isActive('/upcoming.html')}">Upcoming Guest</a>
        <a href="/checkin.html" class="block px-4 py-3 text-sm font-bold rounded-xl transition ${isActive('/checkin.html')}">All Booking</a>
        <a href="/properties.html" class="block px-4 py-3 text-sm font-bold rounded-xl transition ${isActive('/properties.html')}">Property</a>
        <a href="/reports.html" class="block px-4 py-3 text-sm font-bold rounded-xl transition ${isActive('/reports.html')}">Laporan</a>
        ${isAdmin ? `<a href="/units.html" class="block px-4 py-3 text-sm font-bold rounded-xl transition ${isActive('/units.html')}">Unit & iCal</a>` : ''}
        ${isAdmin ? `<a href="/users.html" class="block px-4 py-3 text-sm font-bold rounded-xl transition ${isActive('/users.html')}">Manajemen Akses</a>` : ''}
      </nav>
    </div>
  </div>
  `;

  const existingHeader = document.querySelector('header');
  if (existingHeader) { existingHeader.outerHTML = headerHtml; } else { document.body.insertAdjacentHTML('afterbegin', headerHtml); }
  document.body.insertAdjacentHTML('beforeend', drawerHtml);

  // MODALS
  const modalsHtml = `
  <div id="modalChangeEmail" class="fixed inset-0 bg-black/60 backdrop-blur-sm hidden items-center justify-center p-4 z-[110]">
    <div class="bg-[#1E293B] border border-white/10 rounded-3xl shadow-2xl w-full max-w-md p-8 relative overflow-hidden">
      <div class="h-2 w-full bg-indigo-500 absolute top-0 left-0"></div>
      <h3 class="text-2xl font-extrabold text-white mb-6">Ubah Email</h3>
      <form id="formChangeEmail">
        <div class="space-y-4">
          <div><label class="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-2">Email Baru</label><input type="email" id="newEmail" required class="w-full px-4 py-3 bg-[#0F172A] border border-white/10 rounded-xl text-sm font-semibold text-white focus:ring-2 focus:ring-indigo-500 outline-none"></div>
          <div>
            <label class="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-2">Konfirmasi Password</label>
            <div class="relative">
              <input type="password" id="emailPassword" required class="w-full px-4 py-3 pr-12 bg-[#0F172A] border border-white/10 rounded-xl text-sm font-semibold text-white focus:ring-2 focus:ring-indigo-500 outline-none">
              <button type="button" onclick="togglePwd('emailPassword', this)" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
              </button>
            </div>
          </div>
        </div>
        <div class="flex gap-3 mt-8">
          <button type="button" onclick="closeChangeEmail()" class="flex-1 px-4 py-3 border border-white/10 rounded-xl text-white font-bold hover:bg-white/5 transition">Batal</button>
          <button type="submit" class="flex-1 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg transition">Simpan</button>
        </div>
      </form>
    </div>
  </div>
  <div id="modalChangePwd" class="fixed inset-0 bg-black/60 backdrop-blur-sm hidden items-center justify-center p-4 z-[110]">
    <div class="bg-[#1E293B] border border-white/10 rounded-3xl shadow-2xl w-full max-w-md p-8 relative overflow-hidden">
      <div class="h-2 w-full bg-indigo-500 absolute top-0 left-0"></div>
      <h3 class="text-2xl font-extrabold text-white mb-6">Ganti Password</h3>
      <form id="formChangePwd">
        <div class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-2">Password Lama</label>
            <div class="relative">
              <input type="password" id="oldPassword" required class="w-full px-4 py-3 pr-12 bg-[#0F172A] border border-white/10 rounded-xl text-sm font-semibold text-white focus:ring-2 focus:ring-indigo-500 outline-none">
              <button type="button" onclick="togglePwd('oldPassword', this)" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
              </button>
            </div>
          </div>
          <div>
            <label class="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-2">Password Baru</label>
            <div class="relative">
              <input type="password" id="newPassword" required minlength="6" class="w-full px-4 py-3 pr-12 bg-[#0F172A] border border-white/10 rounded-xl text-sm font-semibold text-white focus:ring-2 focus:ring-indigo-500 outline-none">
              <button type="button" onclick="togglePwd('newPassword', this)" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
              </button>
            </div>
          </div>
          <div>
            <label class="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-2">Konfirmasi</label>
            <div class="relative">
              <input type="password" id="confirmPassword" required minlength="6" class="w-full px-4 py-3 pr-12 bg-[#0F172A] border border-white/10 rounded-xl text-sm font-semibold text-white focus:ring-2 focus:ring-indigo-500 outline-none">
              <button type="button" onclick="togglePwd('confirmPassword', this)" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
              </button>
            </div>
          </div>
        </div>
        <div class="flex gap-3 mt-8">
          <button type="button" onclick="closeChangePwd()" class="flex-1 px-4 py-3 border border-white/10 rounded-xl text-white font-bold hover:bg-white/5 transition">Batal</button>
          <button type="submit" class="flex-1 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg transition">Simpan</button>
        </div>
      </form>
    </div>
  </div>
  <footer class="w-full text-center py-6 mt-auto border-t border-white/5 text-xs text-gray-500 font-semibold tracking-wider uppercase">Design by GF &copy; 2026</footer>
  `;
  document.body.insertAdjacentHTML('beforeend', modalsHtml);

  // SISTEM TOAST NOTIFICATION
  const toastStyle = document.createElement('style');
  toastStyle.innerHTML = `
    #toastContainer { position: fixed; top: 20px; right: 20px; z-index: 9999; display: flex; flex-direction: column; gap: 10px; }
    .custom-toast { 
      background: #1E293B; border: 1px solid rgba(255,255,255,0.1); border-left: 4px solid #10B981; 
      color: #F8FAFC; padding: 16px 20px; border-radius: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.3); 
      display: flex; align-items: center; gap: 12px; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 14px; font-weight: 600;
      transform: translateX(120%); transition: transform 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55); max-width: 350px;
    }
    .custom-toast.show { transform: translateX(0); }
    .custom-toast.error { border-left-color: #EF4444; }
  `;
  document.head.appendChild(toastStyle);

  const toastContainer = document.createElement('div');
  toastContainer.id = 'toastContainer';
  document.body.appendChild(toastContainer);

  window.showToast = function(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = 'custom-toast ' + type;
    let icon = type === 'error' ? '❌' : '✅';
    toast.innerHTML = `<span style="font-size:18px">${icon}</span> <div>${message.replace(/\n/g, '<br>')}</div>`;
    toastContainer.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  };

  // LOGIKA INTERAKSI
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileMenuOverlay = document.getElementById('mobileMenuOverlay');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const closeMobileMenuBtn = document.getElementById('closeMobileMenuBtn');

  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', function() {
      mobileMenuOverlay.classList.remove('hidden');
      void mobileMenuOverlay.offsetWidth; 
      mobileMenuOverlay.classList.remove('opacity-0');
      mobileDrawer.classList.remove('-translate-x-full');
    });
  }
  if (closeMobileMenuBtn) {
    closeMobileMenuBtn.addEventListener('click', function() {
      mobileMenuOverlay.classList.add('opacity-0');
      mobileDrawer.classList.add('-translate-x-full');
      setTimeout(function() { mobileMenuOverlay.classList.add('hidden'); }, 300);
    });
  }
  if (mobileMenuOverlay) {
    mobileMenuOverlay.addEventListener('click', function(e) {
      if (e.target === mobileMenuOverlay) {
        mobileMenuOverlay.classList.add('opacity-0');
        mobileDrawer.classList.add('-translate-x-full');
        setTimeout(function() { mobileMenuOverlay.classList.add('hidden'); }, 300);
      }
    });
  }

  const userBtn = document.getElementById('userMenuBtn');
  const userDrop = document.getElementById('userDropdown');
  if (userBtn && userDrop) {
    userBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      userDrop.classList.toggle('hidden');
    });
    document.addEventListener('click', function () { userDrop.classList.add('hidden'); });
  }

  window.openChangeEmail = function() { userDrop.classList.add('hidden'); document.getElementById('modalChangeEmail').classList.remove('hidden'); document.getElementById('modalChangeEmail').classList.add('flex'); };
  window.closeChangeEmail = function() { document.getElementById('modalChangeEmail').classList.add('hidden'); document.getElementById('modalChangeEmail').classList.remove('flex'); document.getElementById('formChangeEmail').reset(); };
  window.openChangePwd = function() { userDrop.classList.add('hidden'); document.getElementById('modalChangePwd').classList.remove('hidden'); document.getElementById('modalChangePwd').classList.add('flex'); };
  window.closeChangePwd = function() { document.getElementById('modalChangePwd').classList.add('hidden'); document.getElementById('modalChangePwd').classList.remove('flex'); document.getElementById('formChangePwd').reset(); };

  document.getElementById('formChangeEmail').addEventListener('submit', async function(e) {
    e.preventDefault(); 
    const btn = this.querySelector('button[type="submit"]'); 
    btn.disabled = true; 
    btn.textContent = 'Menyimpan...';
    try { 
      const res = await apiFetch('/api/auth/change-email', { method: 'POST', body: JSON.stringify({ newEmail: document.getElementById('newEmail').value, password: document.getElementById('emailPassword').value }) }); 
      const currentUser = JSON.parse(localStorage.getItem('user') || '{}'); 
      currentUser.email = res.data.email; 
      localStorage.setItem('token', res.data.token); 
      localStorage.setItem('user', JSON.stringify(currentUser)); 
      showToast('Email berhasil diubah!', 'success'); 
      closeChangeEmail(); 
      setTimeout(() => window.location.reload(), 1000); 
    } catch (err) { 
      showToast('Gagal: ' + err.message, 'error'); 
    } finally { 
      btn.disabled = false; 
      btn.textContent = 'Simpan'; 
    }
  });

  document.getElementById('formChangePwd').addEventListener('submit', async function(e) {
    e.preventDefault(); 
    const btn = this.querySelector('button[type="submit"]'); 
    btn.disabled = true; 
    btn.textContent = 'Menyimpan...'; 
    
    if (document.getElementById('newPassword').value !== document.getElementById('confirmPassword').value) { 
      showToast('Konfirmasi password tidak cocok!', 'error'); 
      btn.disabled = false; 
      btn.textContent = 'Simpan'; 
      return; 
    }
    
    try { 
      await apiFetch('/api/auth/change-password', { method: 'POST', body: JSON.stringify({ oldPassword: document.getElementById('oldPassword').value, newPassword: document.getElementById('newPassword').value }) }); 
      showToast('Password berhasil diubah!', 'success'); 
      closeChangePwd(); 
    } catch (err) { 
      showToast('Gagal: ' + err.message, 'error'); 
    } finally { 
      btn.disabled = false; 
      btn.textContent = 'Simpan'; 
    }
  });

  // Fungsi Toggle Mata
  window.togglePwd = function(inputId, btn) {
    const input = document.getElementById(inputId);
    if (input.type === 'password') {
      input.type = 'text';
      btn.innerHTML = '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"></path></svg>';
    } else {
      input.type = 'password';
      btn.innerHTML = '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>';
    }
  };

  window.doLogout = function() { localStorage.removeItem('token'); localStorage.removeItem('user'); window.location.href = '/login.html'; };
})();