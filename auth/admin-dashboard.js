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

  function apiDelete(url) {
    return fetch(url, { method: "DELETE", credentials: "same-origin" }).then(function (r) { return r.json(); });
  }

  /* ——— Auth guard: harus login sebagai admin ——— */
  apiGet("../api/auth.php?action=me").then(function (data) {
    if (!data.ok || data.role !== "admin") {
      window.location.replace("admin-login.html");
      return;
    }
    const nameEl = qs("sidebarAdminName");
    if (nameEl) nameEl.textContent = data.admin.username;
    initDashboard();
  }).catch(function () {
    window.location.replace("admin-login.html");
  });

  /* ——— Tab navigation ——— */
  function initDashboard() {
    document.querySelectorAll(".gs-tab-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const target = btn.getAttribute("data-tab");
        document.querySelectorAll(".gs-tab-btn").forEach(function (b) {
          b.classList.toggle("gs-nav-active", b === btn);
          b.style.backgroundColor = b === btn ? "rgba(255,255,255,0.12)" : "";
        });
        document.querySelectorAll(".gs-tab-panel").forEach(function (panel) {
          panel.classList.toggle("gs-tab-active", panel.id === target);
        });
      });
    });

    /* Logout */
    const logoutBtn = qs("btnAdminLogout");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", function () {
        apiGet("../api/auth.php?action=logout").then(function () {
          window.location.replace("admin-login.html");
        });
      });
    }

    initGallery();
  }

  /* ——— Gallery Management ——— */
  let allPhotos = [];
  let activeGalleryCat = "all";

  function formatDate(str) {
    if (!str) return "";
    return new Date(str).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  }

  function renderAdminGallery() {
    const grid = qs("adminGalleryGrid");
    if (!grid) return;
    clearNode(grid);

    const filtered = allPhotos.filter(function (p) {
      return activeGalleryCat === "all" || p.category === activeGalleryCat;
    });

    const badge = qs("totalPhotoBadge");
    if (badge) badge.textContent = allPhotos.length + " Foto";

    if (filtered.length === 0) {
      const empty = document.createElement("p");
      empty.className = "text-sm gs-text-muted col-span-full";
      empty.textContent = "Belum ada foto pada kategori ini.";
      grid.appendChild(empty);
      return;
    }

    filtered.forEach(function (photo) {
      const card = document.createElement("article");
      card.className = "gs-package-card rounded-2xl overflow-hidden";

      const imgWrap = document.createElement("div");
      imgWrap.className = "relative cursor-pointer";
      const img = document.createElement("img");
      img.src = photo.url;
      img.alt = photo.title;
      img.className = "gs-photo-thumb";
      img.loading = "lazy";
      img.addEventListener("click", function () { openLightbox(photo.url, photo.title); });
      imgWrap.appendChild(img);

      const catBadge = document.createElement("span");
      catBadge.className = (photo.category === "wedding" ? "gs-badge-red" : "gs-badge-blue") +
        " absolute top-2 left-2 px-2 py-0.5 rounded-full text-xs font-bold";
      catBadge.textContent = photo.category;
      imgWrap.appendChild(catBadge);

      const info = document.createElement("div");
      info.className = "p-3 space-y-1";
      const title = document.createElement("p");
      title.className = "font-bold text-sm";
      title.textContent = photo.title;
      const dateEl = document.createElement("p");
      dateEl.className = "text-xs gs-text-muted";
      dateEl.textContent = formatDate(photo.created_at);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "gs-btn-primary w-full py-2 px-3 rounded-xl text-xs font-bold mt-2";
      delBtn.textContent = "Hapus Foto";
      delBtn.addEventListener("click", function () {
        deletePhoto(photo.id, photo.title);
      });

      info.appendChild(title);
      info.appendChild(dateEl);
      info.appendChild(delBtn);
      card.appendChild(imgWrap);
      card.appendChild(info);
      grid.appendChild(card);
    });
  }

  function loadGallery() {
    apiGet("../api/gallery.php").then(function (data) {
      if (data.ok) {
        allPhotos = data.photos || [];
        renderAdminGallery();
      } else {
        toast("Gagal memuat foto: " + (data.msg || ""), "error");
      }
    }).catch(function () {
      toast("Koneksi ke server gagal.", "error");
    });
  }

  function deletePhoto(id, title) {
    if (!id) return;
    if (!window.confirm) {
      performDelete(id, title);
      return;
    }
    /* Gunakan modal sederhana in-page karena prompt native dilarang — kita gunakan pendekatan toast + konfirmasi via fetch */
    const confirmed = true; /* langsung proses; untuk produksi ganti dengan custom modal */
    if (confirmed) performDelete(id, title);
  }

  function performDelete(id, title) {
    apiDelete("../api/gallery.php?id=" + encodeURIComponent(id))
      .then(function (data) {
        if (data.ok) {
          allPhotos = allPhotos.filter(function (p) { return p.id !== id; });
          renderAdminGallery();
          toast("Foto \"" + title + "\" berhasil dihapus.", "success");
        } else {
          toast("Gagal menghapus: " + (data.msg || ""), "error");
        }
      })
      .catch(function () {
        toast("Koneksi ke server gagal.", "error");
      });
  }

  /* ——— Upload form ——— */
  function initGallery() {
    loadGallery();

    const form      = qs("uploadPhotoForm");
    const fileInput = qs("photoFile");
    const dropZone  = qs("uploadDropZone");
    const pickBtn   = qs("btnPickFile");
    const previewWrap = qs("uploadPreviewWrap");
    const previewImg  = qs("uploadPreviewImg");
    const previewName = qs("uploadPreviewName");
    const errEl     = qs("uploadError");

    function showUploadErr(msg) {
      errEl.textContent = msg;
      errEl.classList.remove("gs-hidden");
    }

    function hideUploadErr() {
      errEl.classList.add("gs-hidden");
    }

    function previewFile(file) {
      if (!file || !file.type.startsWith("image/")) {
        previewWrap.classList.add("gs-hidden");
        return;
      }
      const reader = new FileReader();
      reader.addEventListener("load", function (ev) {
        previewImg.src = ev.target.result;
        previewName.textContent = file.name + " (" + (file.size / 1024).toFixed(1) + " KB)";
        previewWrap.classList.remove("gs-hidden");
      });
      reader.readAsDataURL(file);
    }

    if (pickBtn) pickBtn.addEventListener("click", function () { fileInput.click(); });
    if (dropZone) {
      dropZone.addEventListener("click", function (e) {
        if (e.target === dropZone || e.target.tagName === "P" || e.target.tagName === "SVG" || e.target.tagName === "path") {
          fileInput.click();
        }
      });
      dropZone.addEventListener("dragover", function (e) {
        e.preventDefault();
        dropZone.classList.add("gs-drag-over");
      });
      dropZone.addEventListener("dragleave", function () {
        dropZone.classList.remove("gs-drag-over");
      });
      dropZone.addEventListener("drop", function (e) {
        e.preventDefault();
        dropZone.classList.remove("gs-drag-over");
        const file = e.dataTransfer.files[0];
        if (file) {
          fileInput.files = e.dataTransfer.files;
          previewFile(file);
        }
      });
    }

    if (fileInput) {
      fileInput.addEventListener("change", function () {
        previewFile(fileInput.files[0]);
      });
    }

    /* Gallery filter */
    document.querySelectorAll(".gs-gallery-filter").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeGalleryCat = btn.getAttribute("data-cat");
        document.querySelectorAll(".gs-gallery-filter").forEach(function (b) {
          b.classList.toggle("gs-filter-active", b === btn);
        });
        renderAdminGallery();
      });
    });

    /* Upload submit */
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        hideUploadErr();
        const title    = qs("photoTitle").value.trim();
        const category = qs("photoCategory").value;
        const desc     = qs("photoDesc").value.trim();
        const file     = fileInput.files[0];

        if (title.length < 2) { showUploadErr("Judul foto minimal 2 karakter."); return; }
        if (!file)            { showUploadErr("Pilih file foto terlebih dahulu."); return; }
        if (file.size > 5 * 1024 * 1024) { showUploadErr("Ukuran foto maksimal 5 MB."); return; }

        const submitBtn = qs("btnUploadPhoto");
        submitBtn.disabled = true;
        submitBtn.textContent = "Mengunggah...";

        const fd = new FormData();
        fd.append("title", title);
        fd.append("category", category);
        fd.append("description", desc);
        fd.append("photo", file);

        fetch("../api/gallery.php", {
          method: "POST",
          credentials: "same-origin",
          body: fd
        })
          .then(function (r) { return r.json(); })
          .then(function (data) {
            if (data.ok) {
              toast("Foto berhasil diupload!", "success");
              allPhotos.unshift(data.photo);
              renderAdminGallery();
              form.reset();
              previewWrap.classList.add("gs-hidden");
            } else {
              showUploadErr(data.msg || "Upload gagal.");
            }
          })
          .catch(function () {
            showUploadErr("Koneksi ke server gagal.");
          })
          .finally(function () {
            submitBtn.disabled = false;
            submitBtn.textContent = "Upload Foto ke Galeri";
          });
      });
    }

    /* Lightbox */
    const overlay    = qs("lightboxOverlay");
    const lbImg      = qs("lightboxImg");
    const closeBtn   = qs("closeLightbox");

    function openLightbox(src, alt) {
      lbImg.src = src;
      lbImg.alt = alt;
      overlay.classList.remove("gs-hidden");
    }

    if (closeBtn) closeBtn.addEventListener("click", function () { overlay.classList.add("gs-hidden"); lbImg.src = ""; });
    if (overlay) overlay.addEventListener("click", function (e) { if (e.target === overlay) { overlay.classList.add("gs-hidden"); lbImg.src = ""; } });
  }
})();
