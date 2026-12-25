(function () {
  const path = window.location.pathname;

  const isActive = (p) => {
    const isMatch = path === p || path === p + '/';
    return isMatch
      ? 'bg-cyan-400/10 text-cyan-400 font-bold border-l-[3px] border-cyan-400'
      : 'text-slate-400 hover:text-cyan-300 hover:bg-white/5 border-l-[3px] border-transparent';
  };

  let user = null;
  try {
    user = JSON.parse(localStorage.getItem('user') || 'null');
  } catch (e) {}

  if (!user) return;

  const name = user.fullName || user.email || 'Admin';
  const initial = name.charAt(0).toUpperCase();
  const email = user.email || '';
  const isAdmin = user.role === 'admin';
  const isOwner = user.role === 'owner';
  const canSyncAll = isAdmin || isOwner;

  const syncEndpoint = isAdmin
    ? '/api/sync/all'
    : '/api/sync/owner/all';

  const syncButton = canSyncAll ? `
    <button type="button" class="owner-sync-btn w-full flex items-center gap-3 px-4 py-3 mx-2 text-sm font-medium rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all duration-200 text-left">
      <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h5M20 20v-5h-5M5.64 15a7 7 0 0011.95 2M18.36 9A7 7 0 006.41 7"></path>
      </svg>
      <span>Sync Semua OTA</span>
    </button>
  ` : '';

  const menuItems = `
    <a href="/" class="flex items-center gap-3 px-4 py-3 mx-2 text-sm font-medium rounded-lg transition-all duration-200 ${isActive('/')}">
      <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
      Dashboard
    </a>

    <a href="/calendar" class="flex items-center gap-3 px-4 py-3 mx-2 text-sm font-medium rounded-lg transition-all duration-200 ${isActive('/calendar')}">
      <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
      Availability Kalender
    </a>

    <a href="/availability" class="flex items-center gap-3 px-4 py-3 mx-2 text-sm font-medium rounded-lg transition-all duration-200 ${isActive('/availability')}">
      <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
      Today Availability
    </a>

    <a href="/checkin-today" class="flex items-center gap-3 px-4 py-3 mx-2 text-sm font-medium rounded-lg transition-all duration-200 ${isActive('/checkin-today')}">
      <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"></path></svg>
      Check-In Today
    </a>

    <a href="/checkout-today" class="flex items-center gap-3 px-4 py-3 mx-2 text-sm font-medium rounded-lg transition-all duration-200 ${isActive('/checkout-today')}">
      <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
      Check-Out Today
    </a>

    <a href="/upcoming" class="flex items-center gap-3 px-4 py-3 mx-2 text-sm font-medium rounded-lg transition-all duration-200 ${isActive('/upcoming')}">
      <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
      Upcoming Guest
    </a>

    <a href="/inhouse-today" class="flex items-center gap-3 px-4 py-3 mx-2 text-sm font-medium rounded-lg transition-all duration-200 ${isActive('/inhouse-today')}">
      <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
      Current Staying
    </a>

    <a href="/checkin" class="flex items-center gap-3 px-4 py-3 mx-2 text-sm font-medium rounded-lg transition-all duration-200 ${isActive('/checkin')}">
      <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path></svg>
      All Booking
    </a>

    <a href="/total-booking" class="flex items-center gap-3 px-4 py-3 mx-2 text-sm font-medium rounded-lg transition-all duration-200 ${isActive('/total-booking')}">
      <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
      </svg>
      Total Booking
    </a>

    <a href="/properties" class="flex items-center gap-3 px-4 py-3 mx-2 text-sm font-medium rounded-lg transition-all duration-200 ${isActive('/properties')}">
      <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>
      Property
    </a>

    <a href="/reports" class="flex items-center gap-3 px-4 py-3 mx-2 text-sm font-medium rounded-lg transition-all duration-200 ${isActive('/reports')}">
      <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707l.293 10a2 2 0 01-2 2z"></path></svg>
      Reports
    </a>

    ${syncButton}

    ${isAdmin ? `
    <a href="/units" class="flex items-center gap-3 px-4 py-3 mx-2 text-sm font-medium rounded-lg transition-all duration-200 ${isActive('/units')}">
      <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2m-14 0a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01"></path></svg>
      Unit & iCal
    </a>` : ''}

    ${isAdmin ? `
    <a href="/users" class="flex items-center gap-3 px-4 py-3 mx-2 text-sm font-medium rounded-lg transition-all duration-200 ${isActive('/users')}">
      <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
      Manajemen Akses
    </a>` : ''}
  `;

  // HEADER
  const headerHtml = `
  <header class="bg-[#0F172A]/90 backdrop-blur-md border-b border-white/5 sticky top-0 z-30 header-fade-in">
    <div class="w-full px-6 lg:px-10 py-3 flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] md:gap-4">

      <div class="flex items-center gap-4 min-w-0">
        <button id="desktopToggleBtn" class="hidden text-gray-300 hover:text-white p-2 -ml-2 rounded-lg hover:bg-white/5 transition shrink-0" title="Tampilkan Menu">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
        </button>

        <button id="mobileMenuBtn" class="md:hidden text-gray-300 hover:text-white p-2 -ml-2 rounded-lg hover:bg-white/5 transition shrink-0">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
        </button>

        <a href="/" class="flex items-center gap-2 md:gap-4 shrink-0">
          <img src="/images/logo.png" alt="Logo" class="w-9 h-9 md:w-14 md:h-14 lg:w-16 lg:h-16 object-contain">
          <span class="font-extrabold text-xl tracking-tight text-white">Property<span class="text-cyan-400">Hub</span></span>
        </a>
      </div>

      <div class="hidden md:flex justify-center items-center">
        <span class="text-sm font-bold tracking-[0.2em] text-slate-300">
          ${isAdmin ? 'ADMIN PANEL' : isOwner ? 'OWNER PANEL' : 'USER PANEL'}
        </span>
      </div>

      <div class="flex items-center justify-self-end shrink-0 gap-2 md:gap-16">
        <div class="hidden md:flex items-center gap-8 text-sm font-bold text-slate-400 tabular-nums md:-translate-x-3 md:mr-6">
          <span id="headerDate" class="whitespace-nowrap">-- -- ----</span>
          <span id="headerClock" class="whitespace-nowrap">--:--:--</span>
        </div>

        <div class="relative flex items-center shrink-0">
          <button id="userMenuBtn" class="flex items-center gap-2 px-2 py-1.5 rounded-full hover:bg-white/10 transition border border-transparent hover:border-white/10">
            <div class="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center text-sm font-extrabold shadow-lg">${initial}</div>
            <span class="user-name text-sm font-bold text-gray-200">${name}</span>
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
    </div>
  </header>
  `;

  const desktopSidebarHtml = `
  <aside id="desktopSidebar" class="hidden md:flex flex-col fixed top-[73px] left-0 w-64 h-[calc(100vh-73px)] bg-[#0B1120] border-r border-white/5 z-20 overflow-x-hidden overflow-y-auto custom-scrollbar">
    <div class="flex-1 overflow-x-hidden overflow-y-auto pt-6 pb-4 space-y-1.5 custom-scrollbar">
      ${menuItems}
    </div>
    <div class="p-4 border-t border-white/5 text-center text-[10px] text-slate-600 font-semibold tracking-wider shrink-0" style="text-transform: none;">
      Design by GF &copy; 2026
    </div>
  </aside>
  `;

  const drawerHtml = `
  <div id="mobileMenuOverlay" class="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] hidden opacity-0 transition-opacity duration-300 md:hidden">
    <div id="mobileDrawer"
         style="top:0;bottom:0;height:auto;max-height:none;padding-bottom:env(safe-area-inset-bottom,0px);"
         class="fixed left-0 w-64 bg-[#0B1120] border-r border-white/5 transform -translate-x-full transition-transform duration-300 flex flex-col shadow-2xl overflow-hidden custom-scrollbar">
      <div class="flex items-center justify-between h-16 border-b border-white/5 shrink-0 px-4">
        <a href="/" class="flex items-center gap-2 shrink-0">
          <img src="/images/logo.png" alt="Logo" class="w-8 h-8 object-contain">
          <span class="font-extrabold text-lg tracking-tight text-white">Property<span class="text-cyan-400">Hub</span></span>
        </a>
        <button id="closeMobileMenuBtn" class="flex items-center justify-center w-8 h-8 rounded-full bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition-colors shrink-0">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
        </button>
      </div>

      <div class="flex-1 min-h-0 overflow-x-hidden overflow-y-auto py-4 space-y-1.5 custom-scrollbar">
        ${menuItems}
      </div>
      <div class="px-4 pt-3 pb-4 border-t border-white/5 text-center text-[10px] text-slate-600 font-semibold tracking-wider uppercase shrink-0">
        Design by GF &copy; 2026
      </div>
    </div>
  </div>
  `;

  const styleHtml = `
  <style>
    body { min-height: 100dvh !important; }
    body main { min-height: 0 !important; flex: 1 1 auto !important; }

    /* Sembunyikan scrollbar sidebar/drawer secara total */
    .custom-scrollbar::-webkit-scrollbar {
      display: none !important;
      width: 0 !important;
      height: 0 !important;
    }
    .custom-scrollbar {
      scrollbar-width: none !important;
      -ms-overflow-style: none !important;
    }

    @keyframes fadeInHeader {
      from { opacity: 0; transform: translateY(-5px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .header-fade-in {
      animation: fadeInHeader 0.4s ease-out forwards;
    }

    .owner-sync-btn:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    .user-name {
      display: none;
    }

    /* ============================================
       iOS 26 LIQUID GLASS — BLACK GLOW + CLEAR GLASS
       ============================================ */

    /* 1) Background — hitam dengan glow warna tipis biar kaca punya sesuatu buat di-blur */
    body {
      background-color: #000000 !important;
      background-image:
        radial-gradient(1000px circle at 10% 0%,   rgba(6, 182, 212, 0.12), transparent 55%),
        radial-gradient(900px circle at 90% 10%,   rgba(99, 102, 241, 0.14), transparent 55%),
        radial-gradient(1100px circle at 50% 110%, rgba(139, 92, 246, 0.12), transparent 60%),
        radial-gradient(700px circle at 85% 90%,   rgba(6, 182, 212, 0.10), transparent 55%) !important;
      background-attachment: fixed !important;
      background-repeat: no-repeat !important;
    }

    /* 2) HEADER — liquid glass di atas hitam + glow */
    header {
      background: linear-gradient(
        180deg,
        rgba(255, 255, 255, 0.08) 0%,
        rgba(255, 255, 255, 0.02) 50%,
        rgba(255, 255, 255, 0.05) 100%
      ) !important;
      backdrop-filter: blur(48px) saturate(190%) !important;
      -webkit-backdrop-filter: blur(48px) saturate(190%) !important;
      border-bottom: 1px solid rgba(255, 255, 255, 0.12) !important;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.22),
        inset 1px 0 0 rgba(255, 255, 255, 0.08),
        inset -1px 0 0 rgba(255, 255, 255, 0.06),
        inset 0 -1px 0 rgba(0, 0, 0, 0.55),
        0 8px 32px rgba(0, 0, 0, 0.75) !important;
    }

    /* 3) SIDEBAR + DRAWER — lebih bening biar glow tembus */
    #desktopSidebar,
    #mobileDrawer {
      background: linear-gradient(
        180deg,
        rgba(255, 255, 255, 0.06) 0%,
        rgba(255, 255, 255, 0.02) 40%,
        rgba(255, 255, 255, 0.04) 100%
      ) !important;
      backdrop-filter: blur(48px) saturate(190%) !important;
      -webkit-backdrop-filter: blur(48px) saturate(190%) !important;
      border-right: 1px solid rgba(255, 255, 255, 0.10) !important;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.18),
        inset -1px 0 0 rgba(0, 0, 0, 0.45),
        12px 0 40px rgba(0, 0, 0, 0.65) !important;
    }

    /* 4) CARDS — liquid glass bening + rounded */
    .glass-card,
    .property-card,
    .booking-card,
    .checkin-card,
    .checkout-card,
    .inhouse-card,
    .total-card,
    .upcoming-card,
    #availabilityList > div,
    #propertyList > .property-card {
      position: relative !important;
      border-radius: 1.75rem !important;
      background: linear-gradient(
        160deg,
        rgba(255, 255, 255, 0.11) 0%,
        rgba(255, 255, 255, 0.035) 50%,
        rgba(255, 255, 255, 0.07) 100%
      ) !important;
      backdrop-filter: blur(44px) saturate(190%) !important;
      -webkit-backdrop-filter: blur(44px) saturate(190%) !important;
      border: 1px solid rgba(255, 255, 255, 0.14) !important;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.24),
        inset 1px 0 0 rgba(255, 255, 255, 0.10),
        inset -1px 0 0 rgba(255, 255, 255, 0.08),
        inset 0 -1px 0 rgba(0, 0, 0, 0.55),
        0 0 0 0.5px rgba(255, 255, 255, 0.04),
        0 20px 50px rgba(0, 0, 0, 0.60),
        0 8px 20px rgba(0, 0, 0, 0.45) !important;
      transition:
        transform 0.25s cubic-bezier(0.4, 0, 0.2, 1),
        box-shadow 0.25s cubic-bezier(0.4, 0, 0.2, 1),
        background 0.25s ease !important;
    }

    /* Khusus property card — border biru tetap ada */
    #propertyList > .property-card {
      border: 2px solid rgba(59, 130, 246, 0.55) !important;
    }

    /* Hover lift — micro-parallax */
    @media (hover: hover) {
      .glass-card:hover,
      .property-card:hover,
      .booking-card:hover,
      .checkin-card:hover,
      .checkout-card:hover,
      .inhouse-card:hover,
      .total-card:hover,
      .upcoming-card:hover,
      #availabilityList > div:hover {
        transform: translateY(-3px) !important;
        background: linear-gradient(
          160deg,
          rgba(255, 255, 255, 0.17) 0%,
          rgba(255, 255, 255, 0.07) 50%,
          rgba(255, 255, 255, 0.11) 100%
        ) !important;
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.32),
          inset 1px 0 0 rgba(255, 255, 255, 0.14),
          inset -1px 0 0 rgba(255, 255, 255, 0.10),
          inset 0 -1px 0 rgba(0, 0, 0, 0.55),
          0 0 0 0.5px rgba(255, 255, 255, 0.06),
          0 28px 70px rgba(0, 0, 0, 0.75),
          0 10px 24px rgba(0, 0, 0, 0.55) !important;
      }
    }

    /* 5) MODALS — frosted glass paling tebal */
    #modalProp > div,
    #modalAddUnit > div,
    #modalIcal > div,
    #modalUser > div,
    #modalStat > div,
    #modalChangeEmail > div,
    #modalChangePwd > div,
    #modalEvent > div {
      border-radius: 2rem !important;
      background: linear-gradient(
        165deg,
        rgba(255, 255, 255, 0.16) 0%,
        rgba(255, 255, 255, 0.08) 40%,
        rgba(255, 255, 255, 0.12) 100%
      ) !important;
      backdrop-filter: blur(54px) saturate(190%) !important;
      -webkit-backdrop-filter: blur(54px) saturate(190%) !important;
      border: 1px solid rgba(255, 255, 255, 0.20) !important;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.30),
        inset 1px 0 0 rgba(255, 255, 255, 0.12),
        inset -1px 0 0 rgba(255, 255, 255, 0.10),
        inset 0 -1px 0 rgba(0, 0, 0, 0.60),
        0 40px 90px rgba(0, 0, 0, 0.85),
        0 16px 40px rgba(0, 0, 0, 0.65) !important;
    }

    /* 6) INPUTS — glass tipis + rounded */
    input,
    select,
    textarea {
      border-radius: 0.9rem !important;
      background: linear-gradient(
        180deg,
        rgba(255, 255, 255, 0.08) 0%,
        rgba(255, 255, 255, 0.03) 100%
      ) !important;
      backdrop-filter: blur(16px) saturate(170%) !important;
      -webkit-backdrop-filter: blur(16px) saturate(170%) !important;
      border-color: rgba(255, 255, 255, 0.14) !important;
      color: #F8FAFC !important;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.14),
        inset 0 -1px 0 rgba(0, 0, 0, 0.45) !important;
    }

    input::placeholder,
    textarea::placeholder {
      color: rgba(248, 250, 252, 0.40) !important;
    }

    /* 7) TOAST — liquid glass */
    .custom-toast {
      border-radius: 1.1rem !important;
      background: linear-gradient(
        160deg,
        rgba(255, 255, 255, 0.14) 0%,
        rgba(255, 255, 255, 0.06) 100%
      ) !important;
      backdrop-filter: blur(34px) saturate(190%) !important;
      -webkit-backdrop-filter: blur(34px) saturate(190%) !important;
      border: 1px solid rgba(255, 255, 255, 0.16) !important;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.24),
        inset 0 -1px 0 rgba(0, 0, 0, 0.50),
        0 20px 50px rgba(0, 0, 0, 0.70) !important;
    }

    /* 8) USER DROPDOWN — liquid glass */
    #userDropdown {
      border-radius: 1.25rem !important;
      background: linear-gradient(
        165deg,
        rgba(255, 255, 255, 0.14) 0%,
        rgba(255, 255, 255, 0.06) 100%
      ) !important;
      backdrop-filter: blur(34px) saturate(190%) !important;
      -webkit-backdrop-filter: blur(34px) saturate(190%) !important;
      border: 1px solid rgba(255, 255, 255, 0.16) !important;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.24),
        inset 0 -1px 0 rgba(0, 0, 0, 0.50),
        0 20px 50px rgba(0, 0, 0, 0.70) !important;
    }

    /* 9) Tombol umum — buletin dikit */
    main button,
    main a[class*="rounded"] {
      border-radius: 0.9rem !important;
    }
    main button.rounded-full,
    main a.rounded-full {
      border-radius: 9999px !important;
    }

    @media (min-width: 768px) {
      .user-name {
        display: inline-block !important;
      }

      body:not(.sidebar-closed) main { padding-left: 18rem !important; padding-right: 2rem !important; }
      body:not(.sidebar-closed) #desktopSidebar { transform: translateX(0); }
      body:not(.sidebar-closed) #desktopToggleBtn { display: none; }

      body.sidebar-closed main { padding-left: 2rem !important; padding-right: 2rem !important; }
      body.sidebar-closed #desktopSidebar { transform: translateX(-100%); }
      body.sidebar-closed #desktopToggleBtn { display: flex; }

      body.mounted main { transition: padding-left 0.3s ease-in-out !important; }
      body.mounted #desktopSidebar { transition: transform 0.3s ease-in-out !important; }

      /* Posisi footer PC */
      body:not(.sidebar-closed) footer {
        margin-left: 16rem !important;
        width: calc(100% - 16rem) !important;
      }

      body.sidebar-closed footer {
        margin-left: 0 !important;
        width: 100% !important;
      }
    }
  </style>
  `;

  document.head.insertAdjacentHTML('beforeend', styleHtml);

  const existingHeader = document.querySelector('header');

  if (existingHeader) {
    existingHeader.outerHTML = headerHtml;
  } else {
    document.body.insertAdjacentHTML('afterbegin', headerHtml);
  }

  document.body.insertAdjacentHTML('beforeend', desktopSidebarHtml);
  document.body.insertAdjacentHTML('beforeend', drawerHtml);

  // TANGGAL DAN JAM HEADER PC
  function updateHeaderClock() {
    const now = new Date();

    const dateElement = document.getElementById('headerDate');
    const clockElement = document.getElementById('headerClock');

    if (!dateElement || !clockElement) return;

    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();

    dateElement.textContent = `${day}-${month}-${year}`;

    clockElement.textContent = now.toLocaleTimeString('en-GB', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  updateHeaderClock();
  setInterval(updateHeaderClock, 1000);

  const modalsHtml = `
  <div id="modalChangeEmail" class="fixed inset-0 bg-black/60 backdrop-blur-sm hidden items-center justify-center p-4 z-[110]">
    <div class="bg-[#1E293B] border border-white/10 rounded-3xl shadow-2xl w-full max-w-md p-8 relative overflow-hidden">
      <div class="h-2 w-full bg-indigo-500 absolute top-0"></div>
      <h3 class="text-2xl font-extrabold text-white mb-6">Ubah Email</h3>
      <form id="formChangeEmail">
        <div class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-2">Email Baru</label>
            <input type="email" id="newEmail" required class="w-full px-4 py-3 bg-[#0F172A] border border-white/10 rounded-xl text-sm font-semibold text-white focus:ring-2 focus:ring-indigo-500 outline-none">
          </div>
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
      <div class="h-2 w-full bg-indigo-500 absolute top-0"></div>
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

  <footer class="w-full text-center py-6 mt-auto border-t border-white/5 text-xs text-gray-500 font-semibold tracking-wider">&copy; 2026 PropertyHub. Semua hak dilindungi.</footer>
  `;

  document.body.insertAdjacentHTML('beforeend', modalsHtml);

  const toastStyle = document.createElement('style');
  toastStyle.innerHTML = `
    #toastContainer {
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .custom-toast {
      background: #1E293B;
      border: 1px solid rgba(255,255,255,0.1);
      border-left: 4px solid #10B981;
      color: #F8FAFC;
      padding: 16px 20px;
      border-radius: 1.1rem;
      box-shadow: 0 10px 30px rgba(0,0,0,0.3);
      display: flex;
      align-items: center;
      gap: 12px;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 14px;
      font-weight: 600;
      transform: translateX(120%);
      transition: transform 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
      max-width: 350px;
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

    const icon = type === 'error' ? '❌' : '✅';

    const content = document.createElement('div');
    content.textContent = message;

    const iconElement = document.createElement('span');
    iconElement.style.fontSize = '18px';
    iconElement.textContent = icon;

    toast.appendChild(iconElement);
    toast.appendChild(content);
    toastContainer.appendChild(toast);

    setTimeout(() => toast.classList.add('show'), 10);

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 5000);
  };

  // Sinkronisasi Admin dan Owner
  let syncRunning = false;

  async function runSync() {
    if (syncRunning) return;

    const buttons = document.querySelectorAll('.owner-sync-btn');
    if (!buttons.length) return;

    syncRunning = true;

    buttons.forEach((button) => {
      button.disabled = true;
      button.classList.add('opacity-50', 'cursor-not-allowed');

      const label = button.querySelector('span');
      if (label) label.textContent = 'Sedang Sync...';
    });

    try {
      const response = await apiFetch(syncEndpoint, {
        method: 'POST'
      });

      const results = Array.isArray(response.data)
        ? response.data
        : [];

      const successCount = results.filter((item) =>
        item.result &&
        !item.result.skipped &&
        item.result.ok !== false &&
        !item.error
      ).length;

      const skippedCount = results.filter((item) =>
        item.result &&
        item.result.skipped &&
        item.result.reason === 'Sync OTA ini sedang berjalan'
      ).length;

      const otherSkippedCount = results.filter((item) =>
        item.result &&
        item.result.skipped &&
        item.result.reason !== 'Sync OTA ini sedang berjalan'
      ).length;

      const failedCount = results.filter((item) =>
        item.error || (item.result && item.result.ok === false)
      ).length;

      if (results.length === 0) {
        showToast('Tidak ada OTA iCal aktif untuk disinkronkan.', 'success');
      } else {
        showToast(
          `Sync selesai. Berhasil: ${successCount}, Gagal: ${failedCount}, Sedang berjalan: ${skippedCount}, Dilewati: ${otherSkippedCount}.`,
          failedCount > 0 ? 'error' : 'success'
        );
      }

      console.log(
        isAdmin ? 'Hasil Sync Semua OTA Admin:' : 'Hasil Sync Semua OTA Owner:',
        results
      );

    } catch (err) {
      showToast(
        'Sync gagal: ' + (err.message || 'Terjadi kesalahan.'),
        'error'
      );

      console.error('Sync Semua OTA Error:', err);

    } finally {
      syncRunning = false;

      buttons.forEach((button) => {
        button.disabled = false;
        button.classList.remove('opacity-50', 'cursor-not-allowed');

        const label = button.querySelector('span');
        if (label) label.textContent = 'Sync Semua OTA';
      });
    }
  }

  document.querySelectorAll('.owner-sync-btn').forEach((button) => {
    button.addEventListener('click', runSync);
  });

  const desktopToggleBtn = document.getElementById('desktopToggleBtn');

  if (desktopToggleBtn) {
    desktopToggleBtn.addEventListener('click', function() {
      document.body.classList.toggle('sidebar-closed');
    });
  }

  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileMenuOverlay = document.getElementById('mobileMenuOverlay');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const closeMobileMenuBtn = document.getElementById('closeMobileMenuBtn');

  if (mobileMenuBtn && mobileMenuOverlay && mobileDrawer) {

    function openMobileMenu() {
      document.body.style.overflow = 'hidden';

      mobileMenuOverlay.classList.remove('hidden');
      void mobileMenuOverlay.offsetWidth;
      mobileMenuOverlay.classList.remove('opacity-0');
      mobileDrawer.classList.remove('-translate-x-full');
    }

    function closeMobileMenu() {
      mobileMenuOverlay.classList.add('opacity-0');
      mobileDrawer.classList.add('-translate-x-full');

      document.body.style.overflow = '';

      setTimeout(function() {
        mobileMenuOverlay.classList.add('hidden');
      }, 300);
    }

    mobileMenuBtn.addEventListener('click', openMobileMenu);

    if (closeMobileMenuBtn) {
      closeMobileMenuBtn.addEventListener('click', closeMobileMenu);
    }

    // Klik di area gelap (overlay) → tutup drawer
    mobileMenuOverlay.addEventListener('click', function(e) {
      if (e.target === mobileMenuOverlay) {
        closeMobileMenu();
      }
    });

    // ESC → tutup drawer (hanya jika sedang terbuka)
    document.addEventListener('keydown', function(e) {
      if (
        e.key === 'Escape' &&
        !mobileMenuOverlay.classList.contains('hidden')
      ) {
        closeMobileMenu();
      }
    });
  }

  const userBtn = document.getElementById('userMenuBtn');
  const userDrop = document.getElementById('userDropdown');

  if (userBtn && userDrop) {
    userBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      userDrop.classList.toggle('hidden');
    });

    document.addEventListener('click', function() {
      userDrop.classList.add('hidden');
    });
  }

  window.openChangeEmail = function() {
    if (userDrop) userDrop.classList.add('hidden');

    document.getElementById('modalChangeEmail').classList.remove('hidden');
    document.getElementById('modalChangeEmail').classList.add('flex');
  };

  window.closeChangeEmail = function() {
    document.getElementById('modalChangeEmail').classList.add('hidden');
    document.getElementById('modalChangeEmail').classList.remove('flex');
    document.getElementById('formChangeEmail').reset();
  };

  window.openChangePwd = function() {
    if (userDrop) userDrop.classList.add('hidden');

    document.getElementById('modalChangePwd').classList.remove('hidden');
    document.getElementById('modalChangePwd').classList.add('flex');
  };

  window.closeChangePwd = function() {
    document.getElementById('modalChangePwd').classList.add('hidden');
    document.getElementById('modalChangePwd').classList.remove('flex');
    document.getElementById('formChangePwd').reset();
  };

  document.getElementById('formChangeEmail').addEventListener('submit', async function(e) {
    e.preventDefault();

    const btn = this.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';

    try {
      const res = await apiFetch('/api/auth/change-email', {
        method: 'POST',
        body: JSON.stringify({
          newEmail: document.getElementById('newEmail').value,
          password: document.getElementById('emailPassword').value
        })
      });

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

    if (
      document.getElementById('newPassword').value !==
      document.getElementById('confirmPassword').value
    ) {
      showToast('Konfirmasi password tidak cocok!', 'error');
      btn.disabled = false;
      btn.textContent = 'Simpan';
      return;
    }

    try {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          oldPassword: document.getElementById('oldPassword').value,
          newPassword: document.getElementById('newPassword').value
        })
      });

      showToast('Password berhasil diubah!', 'success');
      closeChangePwd();

    } catch (err) {
      showToast('Gagal: ' + err.message, 'error');

    } finally {
      btn.disabled = false;
      btn.textContent = 'Simpan';
    }
  });

  window.togglePwd = function(inputId, btn) {
    const input = document.getElementById(inputId);

    if (!input || !btn) return;

    if (input.type === 'password') {
      input.type = 'text';
      btn.innerHTML = '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532 3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"></path></svg>';
    } else {
      input.type = 'password';
      btn.innerHTML = '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>';
    }
  };

  window.doLogout = function() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  setTimeout(() => {
    document.body.classList.add('mounted');
  }, 50);

})();