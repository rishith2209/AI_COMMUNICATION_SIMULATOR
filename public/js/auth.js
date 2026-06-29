/* ============================================
   auth.js — Login & Register logic
   ============================================ */

function togglePassword(inputId, btn) {
  const input = document.getElementById(inputId);
  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = '🙈';
    btn.title = 'Hide password';
  } else {
    input.type = 'password';
    btn.textContent = '👁️';
    btn.title = 'Show password';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  redirectIfLoggedIn();

  /* ── Login Form ─────────────────────────── */
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('login-btn');
      const errEl = document.getElementById('login-error');
      errEl.style.display = 'none';
      setLoading(btn, true);
      try {
        const data = await apiLogin({
          email: document.getElementById('email').value.trim(),
          password: document.getElementById('password').value,
        });
        setAuth(data.token, data.user);
        showToast('Welcome back! 🎉', 'success');
        setTimeout(() => { window.location.href = '/dashboard.html'; }, 600);
      } catch (err) {
        errEl.textContent = err.message;
        errEl.style.display = 'block';
        setLoading(btn, false);
      }
    });
  }

  /* ── Register Form ──────────────────────── */
  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('register-btn');
      const errEl = document.getElementById('register-error');
      errEl.style.display = 'none';

      const pass = document.getElementById('password').value;
      const conf = document.getElementById('confirm-password').value;
      if (pass !== conf) {
        errEl.textContent = 'Passwords do not match.';
        errEl.style.display = 'block';
        return;
      }

      setLoading(btn, true);
      try {
        const data = await apiRegister({
          name:               document.getElementById('name').value.trim(),
          username:           document.getElementById('username').value.trim(),
          email:              document.getElementById('email').value.trim(),
          password:           pass,
          preferred_language: document.getElementById('language').value,
          level:              document.getElementById('level').value,
        });
        setAuth(data.token, data.user);
        showToast('Account created! Welcome aboard 🚀', 'success');
        setTimeout(() => { window.location.href = '/dashboard.html'; }, 700);
      } catch (err) {
        errEl.textContent = err.message;
        errEl.style.display = 'block';
        setLoading(btn, false);
      }
    });
  }
});
