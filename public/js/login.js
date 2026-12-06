const form = document.getElementById('loginForm');
const errorMsg = document.getElementById('errorMsg');
const loginBtn = document.getElementById('loginBtn');

// 1. Buat fungsi notifikasi khusus untuk halaman Login
function showLoginToast(message, type = 'success') {
  const existing = document.getElementById('loginToast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.id = 'loginToast';
  toast.className = `fixed top-5 right-5 z-[9999] px-6 py-4 rounded-xl shadow-2xl font-bold text-sm transform transition-all duration-300 translate-x-full flex items-center gap-3 ${type === 'error' ? 'bg-red-500/90 text-white' : 'bg-green-500/90 text-white'}`;
  toast.innerHTML = `<span>${type === 'error' ? '❌' : '✅'}</span> <div>${message}</div>`;
  document.body.appendChild(toast);

  setTimeout(() => toast.classList.remove('translate-x-full'), 10);
  setTimeout(() => {
    toast.classList.add('translate-x-full');
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

if (getToken()) window.location.href = '/';

form.addEventListener('submit', async function (e) {
  e.preventDefault();
  errorMsg.classList.add('hidden');
  loginBtn.disabled = true;
  loginBtn.textContent = 'Memproses...';
  
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  
  try {
    const result = await apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: email, password: password }) });
    setAuth(result.data.token, result.data.user);
    window.location.href = '/';
  } catch (err) {
    errorMsg.textContent = err.message || 'Login gagal';
    errorMsg.classList.remove('hidden');
    loginBtn.disabled = false;
    loginBtn.textContent = 'Masuk';
  }
});

window.toggleLoginPwd = function() {
  const input = document.getElementById('password');
  const icon = document.getElementById('eyeIcon');
  if (input.type === 'password') {
    input.type = 'text';
    icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"></path>';
  } else {
    input.type = 'password';
    icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>';
  }
};

// --- LOGIKA LUPA PASSWORD ---
let isOtpSent = false;

window.openForgotModal = function() {
  document.getElementById('modalForgot').classList.remove('hidden');
  document.getElementById('modalForgot').classList.add('flex');
  document.getElementById('formForgot').reset();
  document.getElementById('otpSection').classList.add('hidden');
  document.getElementById('btnForgotSubmit').textContent = 'Kirim OTP';
  isOtpSent = false;
};

window.closeForgotModal = function() {
  document.getElementById('modalForgot').classList.add('hidden');
  document.getElementById('modalForgot').classList.remove('flex');
};

document.getElementById('formForgot').addEventListener('submit', async function(e) {
  e.preventDefault();
  const btn = document.getElementById('btnForgotSubmit');
  const email = document.getElementById('forgotEmail').value;

  if (!isOtpSent) {
    // Tahap 1: Minta OTP
    btn.disabled = true; btn.textContent = 'Mengirim...';
    try {
      const res = await apiFetch('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
      showLoginToast(res.message, 'success');
      document.getElementById('otpSection').classList.remove('hidden');
      btn.textContent = 'Simpan Password Baru';
      isOtpSent = true;
    } catch (err) {
      showLoginToast(err.message, 'error');
      btn.textContent = 'Kirim OTP';
    } finally {
      btn.disabled = false;
    }
  } else {
    // Tahap 2: Simpan Password Baru
    const otp = document.getElementById('forgotOtp').value;
    const newPassword = document.getElementById('forgotNewPwd').value;
    
    btn.disabled = true; btn.textContent = 'Menyimpan...';
    try {
      const res = await apiFetch('/api/auth/reset-password', { method: 'POST', body: JSON.stringify({ email, otp, newPassword }) });
      showLoginToast(res.message, 'success');
      closeForgotModal();
    } catch (err) {
      showLoginToast(err.message, 'error');
    } finally {
      btn.disabled = false; btn.textContent = 'Simpan Password Baru';
    }
  }
});
// Fungsi Toggle Mata untuk Password Baru (Lupa Password)
window.toggleForgotPwd = function(btn) {
  const input = document.getElementById('forgotNewPwd');
  if (input.type === 'password') {
    input.type = 'text';
    btn.innerHTML = '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"></path></svg>';
  } else {
    input.type = 'password';
    btn.innerHTML = '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>';
  }
};