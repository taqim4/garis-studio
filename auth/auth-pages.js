"use strict";
(function () {
  /* ——— Helpers ——— */
  function qs(id) { return document.getElementById(id); }

  function toast(msg, type) {
    const container = qs("toastContainer");
    if (!container) return;
    const el = document.createElement("div");
    el.className = "gs-toast" + (type === "error" ? " gs-toast-error" : type === "success" ? " gs-toast-success" : "");
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 4000);
  }

  function showErr(id, msg) {
    const el = qs(id);
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("gs-hidden");
  }

  function hideErr(id) {
    const el = qs(id);
    if (el) el.classList.add("gs-hidden");
  }

  function togglePass(inputId, btnId) {
    const inp = qs(inputId);
    const btn = qs(btnId);
    if (!inp || !btn) return;
    btn.addEventListener("click", function () {
      inp.type = inp.type === "password" ? "text" : "password";
    });
  }

  function apiPost(url, body) {
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); });
  }

  function apiGet(url) {
    return fetch(url, { credentials: "same-origin" }).then(function (r) { return r.json(); });
  }

  /* ——— Redirect jika sudah login ——— */
  function checkAlreadyLoggedIn() {
    apiGet("../api/auth.php?action=me").then(function (data) {
      if (!data.ok) return;
      if (data.role === "admin") { window.location.replace("admin-dashboard.html"); }
      else if (data.role === "user") { window.location.replace("user-dashboard.html"); }
    }).catch(function () {});
  }

  /* ——— Password strength ——— */
  function setupStrengthMeter(inputId) {
    const inp = qs(inputId);
    const bars = [qs("str1"), qs("str2"), qs("str3"), qs("str4")];
    const label = qs("strengthLabel");
    if (!inp || !bars[0]) return;

    function score(pw) {
      let s = 0;
      if (pw.length >= 6) s += 1;
      if (pw.length >= 10) s += 1;
      if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s += 1;
      if (/[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s += 1;
      return s;
    }

    const colors = ["#c8322d", "#f59e0b", "#3b82f6", "#22c55e"];
    const labels = ["Sangat lemah", "Lemah", "Cukup kuat", "Kuat"];

    inp.addEventListener("input", function () {
      const s = score(inp.value);
      bars.forEach(function (b, i) {
        b.style.backgroundColor = i < s ? colors[s - 1] : "#e5e7eb";
      });
      label.textContent = inp.value ? labels[s - 1] || "" : "";
    });
  }

  /* ——— Admin Login ——— */
  const adminForm = qs("adminLoginForm");
  if (adminForm) {
    checkAlreadyLoggedIn();
    togglePass("adminPassword", "toggleAdminPass");

    adminForm.addEventListener("submit", function (e) {
      e.preventDefault();
      hideErr("adminLoginError");
      const username = qs("adminUsername").value.trim();
      const password = qs("adminPassword").value;

      if (!username || !password) {
        showErr("adminLoginError", "Username dan sandi wajib diisi.");
        return;
      }

      const btn = qs("btnAdminLogin");
      btn.disabled = true;
      btn.textContent = "Memeriksa...";

      apiPost("../api/auth.php?action=admin_login", { username, password })
        .then(function (data) {
          if (data.ok) {
            toast("Login berhasil! Mengarahkan ke dashboard...", "success");
            setTimeout(function () { window.location.replace("admin-dashboard.html"); }, 900);
          } else {
            showErr("adminLoginError", data.msg || "Login gagal.");
            btn.disabled = false;
            btn.textContent = "Masuk ke Panel Admin";
          }
        })
        .catch(function () {
          showErr("adminLoginError", "Koneksi ke server gagal. Pastikan XAMPP aktif dan database sudah diimport.");
          btn.disabled = false;
          btn.textContent = "Masuk ke Panel Admin";
        });
    });
  }

  /* ——— User Login ——— */
  const userLoginForm = qs("userLoginForm");
  if (userLoginForm) {
    checkAlreadyLoggedIn();
    togglePass("userPassword", "toggleUserPass");

    userLoginForm.addEventListener("submit", function (e) {
      e.preventDefault();
      hideErr("userLoginError");
      const email    = qs("userEmail").value.trim();
      const password = qs("userPassword").value;

      if (!email || !password) {
        showErr("userLoginError", "Email dan sandi wajib diisi.");
        return;
      }

      const btn = qs("btnUserLogin");
      btn.disabled = true;
      btn.textContent = "Memeriksa...";

      apiPost("../api/auth.php?action=user_login", { email, password })
        .then(function (data) {
          if (data.ok) {
            toast("Halo " + data.name + "! Mengarahkan ke dashboard...", "success");
            setTimeout(function () { window.location.replace("user-dashboard.html"); }, 900);
          } else {
            showErr("userLoginError", data.msg || "Login gagal.");
            btn.disabled = false;
            btn.textContent = "Masuk Sekarang";
          }
        })
        .catch(function () {
          showErr("userLoginError", "Koneksi ke server gagal. Pastikan XAMPP aktif.");
          btn.disabled = false;
          btn.textContent = "Masuk Sekarang";
        });
    });
  }

  /* ——— User Sign Up ——— */
  const signupForm = qs("userSignupForm");
  if (signupForm) {
    checkAlreadyLoggedIn();
    togglePass("signupPassword", "toggleSignupPass");
    setupStrengthMeter("signupPassword");

    signupForm.addEventListener("submit", function (e) {
      e.preventDefault();
      hideErr("signupError");
      const name     = qs("signupName").value.trim();
      const email    = qs("signupEmail").value.trim();
      const phone    = qs("signupPhone").value.trim();
      const password = qs("signupPassword").value;
      const confirm  = qs("signupPasswordConfirm").value;

      if (name.length < 2) { showErr("signupError", "Nama lengkap minimal 2 karakter."); return; }
      if (!email) { showErr("signupError", "Email wajib diisi."); return; }
      if (!phone) { showErr("signupError", "Nomor telepon wajib diisi."); return; }
      if (password.length < 6) { showErr("signupError", "Sandi minimal 6 karakter."); return; }
      if (password !== confirm) { showErr("signupError", "Sandi dan konfirmasi sandi tidak cocok."); return; }

      const btn = qs("btnSignup");
      btn.disabled = true;
      btn.textContent = "Mendaftarkan akun...";

      apiPost("../api/auth.php?action=user_register", { name, email, phone, password })
        .then(function (data) {
          if (data.ok) {
            toast("Akun berhasil dibuat! Silakan login.", "success");
            setTimeout(function () { window.location.replace("user-login.html"); }, 1200);
          } else {
            showErr("signupError", data.msg || "Pendaftaran gagal.");
            btn.disabled = false;
            btn.textContent = "Buat Akun Sekarang";
          }
        })
        .catch(function () {
          showErr("signupError", "Koneksi ke server gagal. Pastikan XAMPP aktif.");
          btn.disabled = false;
          btn.textContent = "Buat Akun Sekarang";
        });
    });
  }
})();
