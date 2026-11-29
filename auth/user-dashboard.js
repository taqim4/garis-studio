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

  function clearNode(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  function apiGet(url) {
    return fetch(url, { credentials: "same-origin" }).then(function (r) { return r.json(); });
  }

  /* ——— Auth guard: harus login sebagai user ——— */
  apiGet("../api/auth.php?action=me").then(function (data) {
    if (!data.ok || data.role !== "user") {
      window.location.replace("user-login.html");
      return;
    }
    const heroName   = qs("heroUserName");
    const headerName = qs("headerUserName");
    if (heroName)   heroName.textContent   = data.user.name;
    if (headerName) headerName.textContent = data.user.name;
    initUserDashboard();
  }).catch(function () {
    window.location.replace("user-login.html");
  });

  /* ——— Logout ——— */
  const logoutBtn = qs("btnUserLogout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
      apiGet("../api/auth.php?action=logout").then(function () {
        window.location.replace("user-login.html");
      });
    });
  }

  /* ——— Gallery ——— */
  let allPhotos = [];
  let activecat = "all";

  function formatDate(str) {
    if (!str) return "";
    return new Date(str).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  }

  function renderGallery() {
    const grid      = qs("galleryGrid");
    const loadState = qs("galleryLoadState");
    if (!grid) return;

    clearNode(grid);
    const filtered = allPhotos.filter(function (p) {
      return activecat === "all" || p.category === activecat;
    });

    if (filtered.length === 0) {
      grid.classList.remove("gs-hidden");
      if (loadState) loadState.classList.add("gs-hidden");
      const el = document.createElement("p");
      el.className = "text-sm gs-text-muted col-span-full text-center py-10";
      el.textContent = "Belum ada foto pada kategori ini.";
      grid.appendChild(el);
      return;
    }

    if (loadState) loadState.classList.add("gs-hidden");
    grid.classList.remove("gs-hidden");

    filtered.forEach(function (photo, idx) {
      const card = document.createElement("article");
      card.className = "gs-photo-card rounded-3xl";
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");
      card.setAttribute("aria-label", "Buka foto: " + photo.title);

      const img = document.createElement("img");
      img.src = photo.url;
      img.alt = photo.title;
      img.loading = idx < 8 ? "eager" : "lazy";

      const info = document.createElement("div");
      info.className = "p-4 space-y-1";

      const badgeRow = document.createElement("div");
      badgeRow.className = "flex items-center justify-between gap-2 mb-1.5";
      const catBadge = document.createElement("span");
      catBadge.className = (photo.category === "wedding" ? "gs-badge-red" : photo.category === "graduation" ? "gs-badge-blue" : "gs-badge-warning") +
        " px-2.5 py-0.5 rounded-full text-xs font-bold";
      catBadge.textContent = photo.category;
      const dateEl = document.createElement("span");
      dateEl.className = "text-xs gs-text-muted";
      dateEl.textContent = formatDate(photo.created_at);
      badgeRow.appendChild(catBadge);
      badgeRow.appendChild(dateEl);

      const titleEl = document.createElement("p");
      titleEl.className = "font-bold text-sm";
      titleEl.textContent = photo.title;

      if (photo.description) {
        const descEl = document.createElement("p");
        descEl.className = "text-xs gs-text-muted mt-0.5";
        descEl.textContent = photo.description;
        info.appendChild(badgeRow);
        info.appendChild(titleEl);
        info.appendChild(descEl);
      } else {
        info.appendChild(badgeRow);
        info.appendChild(titleEl);
      }

      function openThis() { openLightbox(photo); }
      card.addEventListener("click", openThis);
      card.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") openThis(); });

      card.appendChild(img);
      card.appendChild(info);
      grid.appendChild(card);
    });
  }

  function initUserDashboard() {
    apiGet("../api/gallery.php").then(function (data) {
      if (data.ok) {
        allPhotos = data.photos || [];
        renderGallery();
      } else {
        const ls = qs("galleryLoadState");
        if (ls) ls.textContent = "Gagal memuat galeri: " + (data.msg || "");
        toast("Gagal memuat galeri foto.", "error");
      }
    }).catch(function () {
      const ls = qs("galleryLoadState");
      if (ls) ls.textContent = "Koneksi ke server gagal. Pastikan XAMPP aktif.";
      toast("Koneksi ke server gagal.", "error");
    });

    document.querySelectorAll(".gs-gal-filter").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activecat = btn.getAttribute("data-cat");
        document.querySelectorAll(".gs-gal-filter").forEach(function (b) {
          b.classList.toggle("gs-filter-active", b === btn);
        });
        renderGallery();
      });
    });

    /* Lightbox */
    const overlay  = qs("lightboxOverlay");
    const lbImg    = qs("lightboxImg");
    const lbTitle  = qs("lightboxTitle");
    const lbCat    = qs("lightboxCategory");
    const lbDesc   = qs("lightboxDesc");
    const closeBtn = qs("closeLightbox");

    function openLightbox(photo) {
      lbImg.src   = photo.url;
      lbImg.alt   = photo.title;
      lbTitle.textContent = photo.title;
      lbCat.textContent   = photo.category.charAt(0).toUpperCase() + photo.category.slice(1) + " • " + formatDate(photo.created_at);
      lbDesc.textContent  = photo.description || "";
      overlay.classList.remove("gs-hidden");
      closeBtn.focus();
    }

    if (closeBtn) closeBtn.addEventListener("click", function () { overlay.classList.add("gs-hidden"); lbImg.src = ""; });
    if (overlay)  overlay.addEventListener("click", function (e) { if (e.target === overlay) { overlay.classList.add("gs-hidden"); lbImg.src = ""; } });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !overlay.classList.contains("gs-hidden")) {
        overlay.classList.add("gs-hidden"); lbImg.src = "";
      }
    });
  }
})();
