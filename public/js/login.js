document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const forgotForm = document.getElementById('formForgot');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const errorMsg = document.getElementById('errorMsg');
    const loginBtn = document.getElementById('loginBtn');
    const modalForgot = document.getElementById('modalForgot');
    const forgotEmail = document.getElementById('forgotEmail');
    const otpSection = document.getElementById('otpSection');
    const forgotOtp = document.getElementById('forgotOtp');
    const forgotNewPwd = document.getElementById('forgotNewPwd');
    const btnForgotSubmit = document.getElementById('btnForgotSubmit');
    let isOtpSent = false;

    // =================================================
    // SISTEM TOAST MINI (SIMPLE & COMPACT)
    // =================================================
    const style = document.createElement('style');
    style.id = 'propertyhub-toast-style';
    style.textContent = `
        #propertyhub-toast-container {
            position: fixed !important;
            top: 20px !important;
            right: 20px !important;
            z-index: 2147483647 !important;
            display: flex;
            flex-direction: column;
            gap: 10px;
            width: max-content;
            max-width: 320px;
            pointer-events: none;
        }
        
        @keyframes toastSlideIn {
            from { opacity: 0; transform: translateY(-15px) scale(0.95); }
            to { opacity: 1; transform: translateY(0) scale(1); }
        }

        .ph-toast {
            position: relative;
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 14px;
            border-radius: 10px;
            background: #0f172a;
            border: 1px solid rgba(148,163,184,.2);
            box-shadow: 0 10px 25px rgba(0,0,0,.5);
            color: #fff;
            font-family: 'Plus Jakarta Sans', sans-serif;
            animation: toastSlideIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
            pointer-events: auto;
            overflow: hidden;
        }

        .ph-toast-icon {
            width: 22px; height: 22px; min-width: 22px;
            border-radius: 50%; display: flex; align-items: center; justify-content: center;
            font-size: 12px; font-weight: 800;
        }
        .ph-toast.success .ph-toast-icon { color: #10b981; background: rgba(16,185,129,.15); }
        .ph-toast.error .ph-toast-icon { color: #ef4444; background: rgba(239,68,68,.15); }
        .ph-toast.info .ph-toast-icon { color: #3b82f6; background: rgba(59,130,246,.15); }

        .ph-toast-message { 
            font-size: 13px; 
            font-weight: 600; 
            color: #e2e8f0; 
            line-height: 1.4;
        }
        
        .ph-toast-close {
            border: none; background: transparent; color: #64748b;
            font-size: 18px; cursor: pointer; padding: 0; margin-left: 4px; line-height: 1;
            transition: color 0.2s;
        }
        .ph-toast-close:hover { color: white; }

        .ph-toast-progress {
            position: absolute; bottom: 0; left: 0; height: 2px; width: 100%;
            background: linear-gradient(90deg,#3b82f6,#8b5cf6);
            transform-origin: left; animation: ph-toast-timer 4s linear forwards;
        }
        @keyframes ph-toast-timer { from { transform: scaleX(1); } to { transform: scaleX(0); } }

        @media screen and (max-width: 768px) {
            #propertyhub-toast-container {
                top: 16px !important;
                left: 50% !important;
                right: auto !important;
                width: max-content;
                max-width: calc(100vw - 32px);
                transform: translateX(-50%);
            }
        }
    `;

    const oldStyle = document.getElementById('propertyhub-toast-style');
    if (oldStyle) oldStyle.remove();
    document.head.appendChild(style);

    function showLoginToast(message, type = 'success') {
        let container = document.getElementById('propertyhub-toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'propertyhub-toast-container';
            document.documentElement.appendChild(container); 
        }

        const icons = { success: '✓', error: '✕', info: 'i' };

        const toast = document.createElement('div');
        toast.className = `ph-toast ${type}`;

        toast.innerHTML = `
            <div class="ph-toast-icon">${icons[type] || 'i'}</div>
            <div class="ph-toast-message">${message}</div>
            <button class="ph-toast-close" type="button" aria-label="Tutup">&times;</button>
            <div class="ph-toast-progress"></div>
        `;

        container.appendChild(toast);

        let removeTimer = setTimeout(() => {
            clearTimeout(removeTimer);
            toast.style.animation = 'toastSlideIn 0.3s reverse forwards';
            setTimeout(() => {
                toast.remove();
                if (container.children.length === 0) container.remove();
            }, 300);
        }, 4000); // 4 detik

        toast.querySelector('.ph-toast-close').addEventListener('click', () => {
            clearTimeout(removeTimer);
            toast.style.animation = 'toastSlideIn 0.3s reverse forwards';
            setTimeout(() => {
                toast.remove();
                if (container.children.length === 0) container.remove();
            }, 300);
        });
    }

    // =================================================
    // LOGIKA LAINNYA
    // =================================================
    window.toggleLoginPwd = function () {
        if (!passwordInput) return;
        passwordInput.type = passwordInput.type === 'password' ? 'text' : 'password';
    };

    window.openForgotModal = function () {
        if (!modalForgot) return;
        modalForgot.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        isOtpSent = false;
        if (forgotForm) forgotForm.reset();
        if (otpSection) otpSection.style.display = 'none';
        if (forgotEmail) forgotEmail.disabled = false;
        if (btnForgotSubmit) {
            btnForgotSubmit.textContent = 'Kirim OTP';
            btnForgotSubmit.disabled = false;
        }
    };

    window.closeForgotModal = function () {
        if (!modalForgot) return;
        modalForgot.style.display = 'none';
        document.body.style.overflow = '';
        isOtpSent = false;
    };

    if (modalForgot) {
        modalForgot.addEventListener('click', (e) => {
            if (e.target === modalForgot) window.closeForgotModal();
        });
    }

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!emailInput.value || !passwordInput.value) return;
            if (errorMsg) errorMsg.style.display = 'none';
            
            loginBtn.disabled = true;
            loginBtn.textContent = 'Memproses...';

            try {
                const result = await apiFetch('/api/auth/login', {
                    method: 'POST',
                    body: JSON.stringify({ email: emailInput.value.trim(), password: passwordInput.value })
                });

                if (!result?.data?.token) throw new Error(result?.message || 'Data login tidak valid.');
                setAuth(result.data.token, result.data.user);
                window.location.href = '/';
            } catch (error) {
                if (errorMsg) {
                    errorMsg.textContent = error.message || 'Email atau password salah.';
                    errorMsg.style.display = 'block';
                } else {
                    showLoginToast(error.message || 'Email atau password salah.', 'error');
                }
                loginBtn.disabled = false;
                loginBtn.textContent = 'Masuk';
            }
        });
    }

    if (forgotForm) {
        forgotForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = forgotEmail.value.trim();
            // Pesan dipersingkat
            if (!email) return showLoginToast('Email wajib diisi.', 'error'); 

            btnForgotSubmit.disabled = true;
            btnForgotSubmit.textContent = 'Memproses...';

            try {
                if (!isOtpSent) {
                    const result = await apiFetch('/api/auth/forgot-password', {
                        method: 'POST',
                        body: JSON.stringify({ email })
                    });
                    
                    isOtpSent = true;
                    if (otpSection) otpSection.style.display = 'block';
                    if (forgotEmail) forgotEmail.disabled = true;
                    btnForgotSubmit.textContent = 'Simpan Password Baru';
                    btnForgotSubmit.disabled = false;
                    if (forgotOtp) { forgotOtp.required = true; forgotOtp.focus(); }
                    if (forgotNewPwd) forgotNewPwd.required = true;

                    setTimeout(() => {
                        // Pesan dipersingkat
                         showLoginToast('Kode OTP telah terkirim ke email Anda.', 'success');
                    }, 100);
                    
                    return;
                }

                const otp = forgotOtp.value.trim();
                const newPassword = forgotNewPwd.value;

                // Pesan dipersingkat
                if (!otp || !newPassword) throw new Error('Isi OTP dan password baru.');
                if (newPassword.length < 6) throw new Error('Password minimal 6 karakter.');

                const result = await apiFetch('/api/auth/reset-password', {
                    method: 'POST',
                    body: JSON.stringify({ email, otp, newPassword })
                });

                // Pesan dipersingkat
                showLoginToast(result.message || 'Password berhasil diubah.', 'success');
                window.closeForgotModal();
            } catch (error) {
                showLoginToast(error.message || 'Terjadi kesalahan.', 'error');
                btnForgotSubmit.disabled = false;
                btnForgotSubmit.textContent = isOtpSent ? 'Simpan Password Baru' : 'Kirim OTP';
            }
        });
    }

    if (emailInput) emailInput.value = '';
    if (passwordInput) passwordInput.value = '';
});