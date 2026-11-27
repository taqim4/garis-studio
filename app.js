"use strict";

(function () {
  const STORAGE_KEY = "garis_studio_state_v1";

  const PHOTOGRAPHER_CONTACT = {
    name: "Raka Pratama — Lead Photographer",
    displayPhone: "+62 812-3456-7890",
    waDigits: "6281234567890",
    telHref: "tel:+6281234567890"
  };

  function formatDateISO(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function getFutureDate(daysAhead) {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return formatDateISO(d);
  }

  const DEFAULT_PACKAGES = [
    {
      id: "pkg-grad-solo",
      name: "Graduation Personal Warm",
      category: "graduation",
      price: 650000,
      duration: "90 Menit Sesi Outdoor/Studio",
      features: ["1 Fotografer Utama", "25 Foto Edit Warna Hangat", "Semua File Asli Google Drive", "10 Cetak 4R Premium"]
    },
    {
      id: "pkg-grad-group",
      name: "Graduation Sahabat & Keluarga",
      category: "graduation",
      price: 1150000,
      duration: "2,5 Jam Sesi Kampus",
      features: ["1 Fotografer + 1 Asisten", "50 Foto Edit Profesional", "Maksimal 8 Orang dalam Sesi", "2 Cetak Bingkai 10R"]
    },
    {
      id: "pkg-wed-intimate",
      name: "Wedding Intimate Akad",
      category: "wedding",
      price: 2850000,
      duration: "5 Jam Liputan Akad",
      features: ["2 Fotografer Senior", "120 Foto Edit Kurasi", "Flashdisk Eksklusif Garis", "Preview 24 Jam Pertama"]
    },
    {
      id: "pkg-wed-full",
      name: "Wedding Signature Full Day",
      category: "wedding",
      price: 5400000,
      duration: "10 Jam Akad & Resepsi",
      features: ["2 Fotografer + 1 Lighting Crew", "250+ Foto Edit Tone Hangat", "Album Hardcover 20x30 cm", "Gratis Sesi Pre-Wedding Mini"]
    }
  ];

  const DEFAULT_STATE = {
    packages: DEFAULT_PACKAGES,
    orders: [
      {
        id: "GS-1001",
        packageId: "pkg-grad-solo",
        packageName: "Graduation Personal Warm",
        packageCategory: "graduation",
        price: 650000,
        eventDate: getFutureDate(5),
        customerName: "Bagas Prakoso",
        customerPhone: "081298765432",
        notes: "Sesi pagi di halaman rektorat",
        status: "accepted",
        createdAt: formatDateISO(new Date())
      },
      {
        id: "GS-1002",
        packageId: "pkg-wed-intimate",
        packageName: "Wedding Intimate Akad",
        packageCategory: "wedding",
        price: 2850000,
        eventDate: getFutureDate(12),
        customerName: "Sinta & Dimas",
        customerPhone: "085711223344",
        notes: "Akad pukul 08.00 WIB",
        status: "pending",
        createdAt: formatDateISO(new Date())
      }
    ],
    manualBlocks: [
      {
        id: "BLK-1",
        date: getFutureDate(9),
        reason: "Liputan Wedding Eksklusif Luar Kota"
      }
    ]
  };

  let state = loadState();
  let activeFilter = "semua";
  let activeOrderFilter = "all";
  let currentMode = "user";
  let modalConfirmHandler = null;

  const now = new Date();
  let calendarYear = now.getFullYear();
  let calendarMonth = now.getMonth();

  const el = {
    btnModeUser: document.getElementById("btnModeUser"),
    btnModeAdmin: document.getElementById("btnModeAdmin"),
    btnBackToUser: document.getElementById("btnBackToUser"),
    btnMobileMenu: document.getElementById("btnMobileMenu"),
    mobileNav: document.getElementById("mobileNav"),
    userView: document.getElementById("userView"),
    adminView: document.getElementById("adminView"),
    statTotalPackages: document.getElementById("statTotalPackages"),
    statBookedDates: document.getElementById("statBookedDates"),
    statNextSlot: document.getElementById("statNextSlot"),
    packageGrid: document.getElementById("packageGrid"),
    bookingForm: document.getElementById("bookingForm"),
    bookingPackage: document.getElementById("bookingPackage"),
    selectedPkgDuration: document.getElementById("selectedPkgDuration"),
    selectedPkgPrice: document.getElementById("selectedPkgPrice"),
    bookingDate: document.getElementById("bookingDate"),
    dateStatusBanner: document.getElementById("dateStatusBanner"),
    customerName: document.getElementById("customerName"),
    customerPhone: document.getElementById("customerPhone"),
    bookingNotes: document.getElementById("bookingNotes"),
    btnCalPrev: document.getElementById("btnCalPrev"),
    btnCalNext: document.getElementById("btnCalNext"),
    calMonthLabel: document.getElementById("calMonthLabel"),
    calendarGrid: document.getElementById("calendarGrid"),
    publicBookedDatesList: document.getElementById("publicBookedDatesList"),
    badgeBookedCount: document.getElementById("badgeBookedCount"),
    userOrdersList: document.getElementById("userOrdersList"),
    photographerName: document.getElementById("photographerName"),
    photographerPhoneText: document.getElementById("photographerPhoneText"),
    btnCopyPhone: document.getElementById("btnCopyPhone"),
    linkWhatsApp: document.getElementById("linkWhatsApp"),
    linkCallPhone: document.getElementById("linkCallPhone"),
    adminStatPending: document.getElementById("adminStatPending"),
    adminStatAccepted: document.getElementById("adminStatAccepted"),
    adminStatPackages: document.getElementById("adminStatPackages"),
    adminOrdersList: document.getElementById("adminOrdersList"),
    adminPackagesList: document.getElementById("adminPackagesList"),
    adminPackageForm: document.getElementById("adminPackageForm"),
    packageFormTitle: document.getElementById("packageFormTitle"),
    btnCancelEditPkg: document.getElementById("btnCancelEditPkg"),
    editPackageId: document.getElementById("editPackageId"),
    pkgName: document.getElementById("pkgName"),
    pkgCategory: document.getElementById("pkgCategory"),
    pkgPrice: document.getElementById("pkgPrice"),
    pkgDuration: document.getElementById("pkgDuration"),
    pkgFeatures: document.getElementById("pkgFeatures"),
    btnSubmitPackage: document.getElementById("btnSubmitPackage"),
    adminBlockDateForm: document.getElementById("adminBlockDateForm"),
    blockDateInput: document.getElementById("blockDateInput"),
    blockReasonInput: document.getElementById("blockReasonInput"),
    adminBookedDatesList: document.getElementById("adminBookedDatesList"),
    modalOverlay: document.getElementById("modalOverlay"),
    modalTitle: document.getElementById("modalTitle"),
    modalBody: document.getElementById("modalBody"),
    modalCloseBtn: document.getElementById("modalCloseBtn"),
    modalCancelBtn: document.getElementById("modalCancelBtn"),
    modalConfirmBtn: document.getElementById("modalConfirmBtn"),
    toastContainer: document.getElementById("toastContainer")
  };

  function cloneDefault() {
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }

  function isValidDateStr(str) {
    return typeof str === "string" && /^\d{4}-\d{2}-\d{2}$/.test(str);
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefault();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.packages) || !Array.isArray(parsed.orders) || !Array.isArray(parsed.manualBlocks)) {
        return cloneDefault();
      }
      return parsed;
    } catch (_err) {
      return cloneDefault();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      showToast("Gagal menyimpan perubahan ke penyimpanan lokal.", "error");
    }
  }

  function formatRupiah(amount) {
    return "Rp " + Number(amount || 0).toLocaleString("id-ID");
  }

  function formatIndoDate(dateStr) {
    if (!isValidDateStr(dateStr)) return "-";
    const parts = dateStr.split("-");
    const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return dateObj.toLocaleDateString("id-ID", {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  function formatShortDate(dateStr) {
    if (!isValidDateStr(dateStr)) return "-";
    const parts = dateStr.split("-");
    const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return dateObj.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short"
    });
  }

  function clearNode(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function createEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof text === "string") node.textContent = text;
    return node;
  }

  function getBookedDateMap() {
    const map = new Map();
    state.orders.forEach(function (order) {
      if (order.status === "accepted" && isValidDateStr(order.eventDate)) {
        map.set(order.eventDate, {
          date: order.eventDate,
          source: "order",
          refId: order.id,
          label: order.packageName + " (" + order.customerName + ")"
        });
      }
    });
    state.manualBlocks.forEach(function (blk) {
      if (isValidDateStr(blk.date) && !map.has(blk.date)) {
        map.set(blk.date, {
          date: blk.date,
          source: "manual",
          refId: blk.id,
          label: blk.reason
        });
      }
    });
    return map;
  }

  function getSortedBookedEntries() {
    return Array.from(getBookedDateMap().values()).sort(function (a, b) {
      return a.date.localeCompare(b.date);
    });
  }

  function findNextAvailableDate() {
    const bookedMap = getBookedDateMap();
    const probe = new Date();
    probe.setDate(probe.getDate() + 1);
    for (let i = 0; i < 90; i += 1) {
      const candidate = formatDateISO(probe);
      if (!bookedMap.has(candidate)) {
        return formatShortDate(candidate);
      }
      probe.setDate(probe.getDate() + 1);
    }
    return "Cek Kalender";
  }

  function showToast(message, type) {
    const toast = createEl("div", "gs-toast", message);
    if (type === "error") toast.classList.add("gs-toast-error");
    if (type === "success") toast.classList.add("gs-toast-success");
    el.toastContainer.appendChild(toast);
    setTimeout(function () {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 3600);
  }

  function openModal(options) {
    el.modalTitle.textContent = options.title || "Konfirmasi";
    clearNode(el.modalBody);

    if (Array.isArray(options.lines)) {
      options.lines.forEach(function (line) {
        el.modalBody.appendChild(createEl("p", "", line));
      });
    } else if (options.message) {
      el.modalBody.appendChild(createEl("p", "", options.message));
    }

    el.modalConfirmBtn.textContent = options.confirmText || "Ya, Lanjutkan";
    if (options.hideCancel) {
      el.modalCancelBtn.classList.add("gs-hidden");
    } else {
      el.modalCancelBtn.classList.remove("gs-hidden");
      el.modalCancelBtn.textContent = options.cancelText || "Batal";
    }

    modalConfirmHandler = typeof options.onConfirm === "function" ? options.onConfirm : null;
    el.modalOverlay.classList.remove("gs-hidden");
  }

  function closeModal() {
    el.modalOverlay.classList.add("gs-hidden");
    modalConfirmHandler = null;
  }

  function setMode(mode) {
    currentMode = mode === "admin" ? "admin" : "user";
    if (currentMode === "admin") {
      el.userView.classList.add("gs-hidden");
      el.adminView.classList.remove("gs-hidden");
      el.btnModeAdmin.classList.add("gs-mode-active");
      el.btnModeUser.classList.remove("gs-mode-active");
    } else {
      el.adminView.classList.add("gs-hidden");
      el.userView.classList.remove("gs-hidden");
      el.btnModeUser.classList.add("gs-mode-active");
      el.btnModeAdmin.classList.remove("gs-mode-active");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderPhotographerInfo() {
    el.photographerName.textContent = PHOTOGRAPHER_CONTACT.name;
    el.photographerPhoneText.textContent = PHOTOGRAPHER_CONTACT.displayPhone;
    const message = encodeURIComponent("Halo Garis Studio, saya ingin bertanya mengenai paket fotografi graduation/wedding.");
    el.linkWhatsApp.setAttribute("href", "https://wa.me/" + PHOTOGRAPHER_CONTACT.waDigits + "?text=" + message);
    el.linkCallPhone.setAttribute("href", PHOTOGRAPHER_CONTACT.telHref);
  }

  function renderStats() {
    const bookedEntries = getSortedBookedEntries();
    el.statTotalPackages.textContent = String(state.packages.length);
    el.statBookedDates.textContent = String(bookedEntries.length);
    el.statNextSlot.textContent = findNextAvailableDate();
    el.badgeBookedCount.textContent = String(bookedEntries.length) + " Terisi";

    const pendingCount = state.orders.filter(function (o) { return o.status === "pending"; }).length;
    const acceptedCount = state.orders.filter(function (o) { return o.status === "accepted"; }).length;
    el.adminStatPending.textContent = String(pendingCount);
    el.adminStatAccepted.textContent = String(acceptedCount);
    el.adminStatPackages.textContent = String(state.packages.length);
  }

  function setPackageFilter(filterValue) {
    activeFilter = filterValue || "semua";
    document.querySelectorAll(".gs-filter-btn").forEach(function (btn) {
      btn.classList.toggle("gs-filter-active", btn.getAttribute("data-filter") === activeFilter);
    });
    renderPackagesGrid();
  }

  function renderPackagesGrid() {
    clearNode(el.packageGrid);
    const filtered = state.packages.filter(function (pkg) {
      return activeFilter === "semua" || pkg.category === activeFilter;
    });

    if (filtered.length === 0) {
      el.packageGrid.appendChild(createEl("div", "gs-card rounded-2xl p-6 col-span-full text-center gs-text-muted text-sm", "Belum ada paket pada kategori ini."));
      return;
    }

    filtered.forEach(function (pkg, idx) {
      const isWedding = pkg.category === "wedding";
      const card = createEl("article", "gs-package-card rounded-3xl flex flex-col justify-between");

      const strip = createEl("div", isWedding ? "gs-pkg-strip-red" : "gs-pkg-strip-blue");
      card.appendChild(strip);

      const inner = createEl("div", "p-6 flex-1 flex flex-col justify-between gap-5");
      const top = createEl("div", "space-y-3");

      const badgeRow = createEl("div", "flex items-center justify-between gap-2");
      const badge = createEl("span", (isWedding ? "gs-badge-red" : "gs-badge-blue") + " px-3 py-1 rounded-full text-xs font-bold uppercase", pkg.category);
      badgeRow.appendChild(badge);

      if (idx === 1 || pkg.id === "pkg-wed-intimate") {
        badgeRow.appendChild(createEl("span", "gs-badge-warning px-2.5 py-1 rounded-full text-xs font-bold", "Favorit"));
      } else {
        badgeRow.appendChild(createEl("span", "text-xs font-semibold gs-text-muted", pkg.duration));
      }

      const title = createEl("h3", "gs-heading text-xl font-bold", pkg.name);
      const durationSub = createEl("p", "text-xs gs-text-muted font-medium", pkg.duration);
      const price = createEl("p", "text-2xl sm:text-3xl font-extrabold " + (isWedding ? "gs-accent-red" : "gs-accent-blue"), formatRupiah(pkg.price));

      const featList = createEl("ul", "space-y-2 text-sm gs-text-muted pt-1");
      (pkg.features || []).forEach(function (feat) {
        const li = createEl("li", "flex items-start gap-2.5");
        const bullet = createEl("span", (isWedding ? "gs-badge-red" : "gs-badge-blue") + " w-5 h-5 rounded-full inline-flex items-center justify-center text-xs font-bold flex-shrink-0", "✓");
        const featText = createEl("span", "", feat);
        li.appendChild(bullet);
        li.appendChild(featText);
        featList.appendChild(li);
      });

      top.appendChild(badgeRow);
      top.appendChild(title);
      top.appendChild(durationSub);
      top.appendChild(price);
      top.appendChild(featList);

      const pickBtn = createEl("button", (isWedding ? "gs-btn-primary" : "gs-btn-secondary") + " w-full py-3 px-4 rounded-2xl text-sm font-bold", "Pilih Paket Ini");
      pickBtn.type = "button";
      pickBtn.addEventListener("click", function () {
        el.bookingPackage.value = pkg.id;
        updateSelectedPackageSummary();
        document.getElementById("booking").scrollIntoView({ behavior: "smooth" });
        showToast("Paket \"" + pkg.name + "\" dipilih.", "success");
      });

      inner.appendChild(top);
      inner.appendChild(pickBtn);
      card.appendChild(inner);
      el.packageGrid.appendChild(card);
    });
  }

  function updateSelectedPackageSummary() {
    const selected = state.packages.find(function (p) { return p.id === el.bookingPackage.value; });
    if (!selected) {
      el.selectedPkgDuration.textContent = "-";
      el.selectedPkgPrice.textContent = "-";
      return;
    }
    el.selectedPkgDuration.textContent = selected.duration;
    el.selectedPkgPrice.textContent = formatRupiah(selected.price);
  }

  function renderBookingSelect() {
    const previous = el.bookingPackage.value;
    clearNode(el.bookingPackage);
    state.packages.forEach(function (pkg) {
      const opt = document.createElement("option");
      opt.value = pkg.id;
      opt.textContent = pkg.name + " (" + pkg.category.toUpperCase() + " — " + formatRupiah(pkg.price) + ")";
      el.bookingPackage.appendChild(opt);
    });
    if (previous && state.packages.some(function (p) { return p.id === previous; })) {
      el.bookingPackage.value = previous;
    }
    updateSelectedPackageSummary();
  }

  function updateDateAvailabilityBanner() {
    const dateVal = el.bookingDate.value;
    if (!dateVal) {
      el.dateStatusBanner.classList.add("gs-hidden");
      return;
    }
    const bookedMap = getBookedDateMap();
    el.dateStatusBanner.classList.remove("gs-hidden", "gs-status-available", "gs-status-booked");

    if (bookedMap.has(dateVal)) {
      el.dateStatusBanner.classList.add("gs-status-booked");
      el.dateStatusBanner.textContent = "Tanggal " + formatIndoDate(dateVal) + " sudah dibooking. Silakan pilih tanggal lain.";
    } else {
      el.dateStatusBanner.classList.add("gs-status-available");
      el.dateStatusBanner.textContent = "Tanggal " + formatIndoDate(dateVal) + " tersedia untuk pemesanan.";
    }
  }

  function renderCalendar() {
    clearNode(el.calendarGrid);
    const monthDate = new Date(calendarYear, calendarMonth, 1);
    el.calMonthLabel.textContent = monthDate.toLocaleDateString("id-ID", {
      month: "long",
      year: "numeric"
    });

    const firstWeekday = monthDate.getDay();
    const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
    const todayStr = formatDateISO(new Date());
    const selectedStr = el.bookingDate.value;
    const bookedMap = getBookedDateMap();

    for (let blank = 0; blank < firstWeekday; blank += 1) {
      el.calendarGrid.appendChild(createEl("div", "gs-cal-empty", ""));
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateStr = calendarYear + "-" + String(calendarMonth + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = String(day);

      if (dateStr < todayStr) {
        btn.className = "gs-cal-day gs-cal-past";
        btn.disabled = true;
      } else if (bookedMap.has(dateStr)) {
        btn.className = "gs-cal-day gs-cal-booked";
        btn.disabled = true;
        btn.setAttribute("title", "Sudah dibooking");
      } else if (selectedStr === dateStr) {
        btn.className = "gs-cal-day gs-cal-selected";
        btn.addEventListener("click", function () {
          el.bookingDate.value = dateStr;
          updateDateAvailabilityBanner();
          renderCalendar();
        });
      } else {
        btn.className = "gs-cal-day gs-cal-open";
        btn.addEventListener("click", function () {
          el.bookingDate.value = dateStr;
          updateDateAvailabilityBanner();
          renderCalendar();
          showToast("Tanggal " + formatIndoDate(dateStr) + " dipilih.", "success");
        });
      }

      el.calendarGrid.appendChild(btn);
    }
  }

  function renderPublicBookedDates() {
    clearNode(el.publicBookedDatesList);
    const entries = getSortedBookedEntries();
    if (entries.length === 0) {
      el.publicBookedDatesList.appendChild(createEl("p", "text-xs sm:text-sm gs-text-muted", "Semua tanggal masih terbuka."));
      return;
    }
    entries.forEach(function (entry) {
      const row = createEl("div", "gs-highlight-item px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-2 text-xs sm:text-sm");
      row.appendChild(createEl("span", "font-bold", formatIndoDate(entry.date)));
      row.appendChild(createEl("span", "gs-badge-red px-2.5 py-0.5 rounded-full text-xs font-bold", "Sudah Dibooking"));
      el.publicBookedDatesList.appendChild(row);
    });
  }

  function getStatusMeta(status) {
    if (status === "accepted") return { label: "Diterima", cls: "gs-badge-success" };
    if (status === "rejected") return { label: "Ditolak", cls: "gs-badge-red" };
    return { label: "Menunggu Konfirmasi", cls: "gs-badge-warning" };
  }

  function renderUserOrders() {
    clearNode(el.userOrdersList);
    if (state.orders.length === 0) {
      el.userOrdersList.appendChild(createEl("p", "text-sm gs-text-muted", "Belum ada pesanan yang dibuat."));
      return;
    }
    state.orders.slice().reverse().forEach(function (order) {
      const meta = getStatusMeta(order.status);
      const card = createEl("div", "gs-highlight-item rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3");

      const left = createEl("div", "space-y-1");
      const head = createEl("div", "flex flex-wrap items-center gap-2");
      head.appendChild(createEl("span", "gs-badge-blue px-2.5 py-0.5 rounded-lg text-xs font-extrabold", order.id));
      head.appendChild(createEl("span", "font-bold text-sm", order.packageName));
      head.appendChild(createEl("span", meta.cls + " px-2.5 py-0.5 rounded-full text-xs font-bold", meta.label));
      const sub = createEl("p", "text-xs gs-text-muted", "Atas nama: " + order.customerName + " (" + order.customerPhone + ") • Tanggal: " + formatIndoDate(order.eventDate));
      left.appendChild(head);
      left.appendChild(sub);

      const price = createEl("span", "font-extrabold text-sm sm:text-base gs-accent-blue flex-shrink-0", formatRupiah(order.price));
      card.appendChild(left);
      card.appendChild(price);
      el.userOrdersList.appendChild(card);
    });
  }

  function renderAdminOrders() {
    clearNode(el.adminOrdersList);
    const filteredOrders = state.orders.slice().reverse().filter(function (order) {
      return activeOrderFilter === "all" || order.status === activeOrderFilter;
    });

    if (filteredOrders.length === 0) {
      el.adminOrdersList.appendChild(createEl("p", "text-sm gs-text-muted", "Tidak ada pesanan pada filter ini."));
      return;
    }

    filteredOrders.forEach(function (order) {
      const meta = getStatusMeta(order.status);
      const item = createEl("div", "gs-highlight-item rounded-2xl p-4 space-y-3");

      const top = createEl("div", "flex flex-wrap items-start justify-between gap-2");
      const info = createEl("div", "space-y-1");
      info.appendChild(createEl("p", "font-bold text-sm sm:text-base", order.id + " • " + order.packageName));
      info.appendChild(createEl("p", "text-xs sm:text-sm gs-text-muted", "Pemesan: " + order.customerName + " • Telp: " + order.customerPhone));
      info.appendChild(createEl("p", "text-xs sm:text-sm font-bold gs-accent-blue", "Tanggal Acara: " + formatIndoDate(order.eventDate) + " (" + formatRupiah(order.price) + ")"));
      if (order.notes) {
        info.appendChild(createEl("p", "text-xs gs-text-muted", "Catatan: " + order.notes));
      }

      const badge = createEl("span", meta.cls + " px-3 py-1 rounded-full text-xs font-bold", meta.label);
      top.appendChild(info);
      top.appendChild(badge);
      item.appendChild(top);

      const actions = createEl("div", "flex flex-wrap gap-2 pt-1");
      if (order.status === "pending") {
        const acceptBtn = createEl("button", "gs-btn-secondary px-3.5 py-2 rounded-xl text-xs font-bold", "Terima Pesanan");
        acceptBtn.type = "button";
        acceptBtn.addEventListener("click", function () {
          acceptOrder(order.id);
        });

        const rejectBtn = createEl("button", "gs-btn-outline px-3.5 py-2 rounded-xl text-xs font-bold", "Tolak");
        rejectBtn.type = "button";
        rejectBtn.addEventListener("click", function () {
          openModal({
            title: "Tolak Pesanan " + order.id + "?",
            message: "Pesanan atas nama " + order.customerName + " akan ditandai ditolak.",
            confirmText: "Ya, Tolak",
            onConfirm: function () {
              order.status = "rejected";
              saveState();
              renderAll();
              showToast("Pesanan " + order.id + " ditolak.", "success");
            }
          });
        });

        actions.appendChild(acceptBtn);
        actions.appendChild(rejectBtn);
      } else if (order.status === "accepted") {
        const releaseBtn = createEl("button", "gs-btn-outline px-3.5 py-2 rounded-xl text-xs font-bold", "Batalkan Penerimaan");
        releaseBtn.type = "button";
        releaseBtn.addEventListener("click", function () {
          openModal({
            title: "Batalkan Penerimaan " + order.id + "?",
            message: "Tanggal " + formatIndoDate(order.eventDate) + " akan dibuka kembali jika tidak ada blokir lain.",
            confirmText: "Buka Kembali",
            onConfirm: function () {
              order.status = "pending";
              saveState();
              renderAll();
              showToast("Status pesanan dikembalikan ke menunggu.", "success");
            }
          });
        });
        actions.appendChild(releaseBtn);
      }

      if (actions.childNodes.length > 0) {
        item.appendChild(actions);
      }
      el.adminOrdersList.appendChild(item);
    });
  }

  function acceptOrder(orderId) {
    const target = state.orders.find(function (o) { return o.id === orderId; });
    if (!target) return;

    const bookedMap = getBookedDateMap();
    const existing = bookedMap.get(target.eventDate);
    if (existing && !(existing.source === "order" && existing.refId === target.id)) {
      showToast("Gagal menerima: tanggal " + formatIndoDate(target.eventDate) + " sudah terisi oleh jadwal lain.", "error");
      return;
    }

    target.status = "accepted";
    saveState();
    renderAll();
    showToast("Pesanan " + target.id + " diterima dan tanggal terkunci!", "success");
  }

  function renderAdminPackages() {
    clearNode(el.adminPackagesList);
    if (state.packages.length === 0) {
      el.adminPackagesList.appendChild(createEl("p", "text-sm gs-text-muted", "Belum ada paket fotografi."));
      return;
    }

    state.packages.forEach(function (pkg) {
      const row = createEl("div", "gs-highlight-item rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3");
      const info = createEl("div", "space-y-1");
      const titleLine = createEl("div", "flex flex-wrap items-center gap-2");
      titleLine.appendChild(createEl("span", "font-bold text-sm", pkg.name));
      titleLine.appendChild(createEl("span", (pkg.category === "wedding" ? "gs-badge-red" : "gs-badge-blue") + " px-2 py-0.5 rounded-full text-xs font-bold uppercase", pkg.category));
      info.appendChild(titleLine);
      info.appendChild(createEl("p", "text-xs gs-text-muted", formatRupiah(pkg.price) + " • " + pkg.duration));

      const btns = createEl("div", "flex items-center gap-2 flex-shrink-0");
      const editBtn = createEl("button", "gs-btn-outline px-3 py-1.5 rounded-xl text-xs font-bold", "Perbarui");
      editBtn.type = "button";
      editBtn.addEventListener("click", function () {
        startEditPackage(pkg);
      });

      const delBtn = createEl("button", "gs-btn-primary px-3 py-1.5 rounded-xl text-xs font-bold", "Hapus");
      delBtn.type = "button";
      delBtn.addEventListener("click", function () {
        openModal({
          title: "Hapus Paket?",
          message: "Paket \"" + pkg.name + "\" akan dihapus dari katalog pemesanan.",
          confirmText: "Hapus Paket",
          onConfirm: function () {
            state.packages = state.packages.filter(function (item) { return item.id !== pkg.id; });
            saveState();
            resetPackageForm();
            renderAll();
            showToast("Paket berhasil dihapus.", "success");
          }
        });
      });

      btns.appendChild(editBtn);
      btns.appendChild(delBtn);
      row.appendChild(info);
      row.appendChild(btns);
      el.adminPackagesList.appendChild(row);
    });
  }

  function startEditPackage(pkg) {
    el.editPackageId.value = pkg.id;
    el.pkgName.value = pkg.name;
    el.pkgCategory.value = pkg.category;
    el.pkgPrice.value = String(pkg.price);
    el.pkgDuration.value = pkg.duration;
    el.pkgFeatures.value = (pkg.features || []).join(", ");
    el.packageFormTitle.textContent = "Perbarui Paket: " + pkg.name;
    el.btnSubmitPackage.textContent = "Simpan Perubahan Paket";
    el.btnCancelEditPkg.classList.remove("gs-hidden");
    el.pkgName.focus();
  }

  function resetPackageForm() {
    el.adminPackageForm.reset();
    el.editPackageId.value = "";
    el.packageFormTitle.textContent = "Tambah Paket Baru";
    el.btnSubmitPackage.textContent = "Simpan Paket Baru";
    el.btnCancelEditPkg.classList.add("gs-hidden");
  }

  function renderAdminBookedDates() {
    clearNode(el.adminBookedDatesList);
    const entries = getSortedBookedEntries();
    if (entries.length === 0) {
      el.adminBookedDatesList.appendChild(createEl("p", "text-xs gs-text-muted", "Belum ada tanggal terbooking."));
      return;
    }

    entries.forEach(function (entry) {
      const row = createEl("div", "gs-highlight-item px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-xs");
      const info = createEl("div", "space-y-0.5");
      info.appendChild(createEl("p", "font-bold", formatIndoDate(entry.date)));
      info.appendChild(createEl("p", "gs-text-muted", entry.label));
      row.appendChild(info);

      if (entry.source === "manual") {
        const unlockBtn = createEl("button", "gs-btn-outline px-2.5 py-1 rounded-lg text-xs font-bold flex-shrink-0", "Buka");
        unlockBtn.type = "button";
        unlockBtn.addEventListener("click", function () {
          state.manualBlocks = state.manualBlocks.filter(function (b) { return b.id !== entry.refId; });
          saveState();
          renderAll();
          showToast("Tanggal " + formatIndoDate(entry.date) + " dibuka kembali.", "success");
        });
        row.appendChild(unlockBtn);
      } else {
        row.appendChild(createEl("span", "gs-badge-blue px-2 py-0.5 rounded-full text-xs font-bold flex-shrink-0", "Dari Pesanan"));
      }
      el.adminBookedDatesList.appendChild(row);
    });
  }

  function handleBookingSubmit(event) {
    event.preventDefault();

    const packageId = el.bookingPackage.value;
    const eventDate = el.bookingDate.value;
    const customerName = el.customerName.value.trim();
    const rawPhone = el.customerPhone.value.trim();
    const cleanPhone = rawPhone.replace(/[\s-]/g, "");
    const notes = el.bookingNotes.value.trim();

    const pkg = state.packages.find(function (p) { return p.id === packageId; });
    if (!pkg) {
      showToast("Silakan pilih paket fotografi terlebih dahulu.", "error");
      return;
    }
    if (!isValidDateStr(eventDate)) {
      showToast("Silakan pilih tanggal pemotretan yang valid.", "error");
      return;
    }

    const todayStr = formatDateISO(new Date());
    if (eventDate < todayStr) {
      showToast("Tanggal pemotretan tidak boleh di masa lalu.", "error");
      return;
    }

    if (getBookedDateMap().has(eventDate)) {
      showToast("Maaf, tanggal tersebut sudah dibooking. Pilih tanggal lain.", "error");
      return;
    }

    if (customerName.length < 2 || customerName.length > 80) {
      showToast("Nama lengkap wajib diisi (2–80 karakter).", "error");
      el.customerName.focus();
      return;
    }

    if (!/^(\+62|62|0)8[1-9][0-9]{6,11}$/.test(cleanPhone)) {
      showToast("Nomor telepon tidak valid. Gunakan format Indonesia (mis. 081234567890).", "error");
      el.customerPhone.focus();
      return;
    }

    const newOrder = {
      id: "GS-" + String(1000 + state.orders.length + 1),
      packageId: pkg.id,
      packageName: pkg.name,
      packageCategory: pkg.category,
      price: pkg.price,
      eventDate: eventDate,
      customerName: customerName,
      customerPhone: cleanPhone,
      notes: notes.slice(0, 250),
      status: "pending",
      createdAt: todayStr
    };

    state.orders.push(newOrder);
    saveState();
    el.bookingForm.reset();
    renderAll();

    openModal({
      title: "Permintaan Booking Terkirim!",
      lines: [
        "Kode Pesanan: " + newOrder.id,
        "Paket: " + newOrder.packageName + " (" + formatRupiah(newOrder.price) + ")",
        "Tanggal: " + formatIndoDate(newOrder.eventDate),
        "Nama & Telepon: " + newOrder.customerName + " (" + newOrder.customerPhone + ")",
        "Admin akan segera meninjau dan mengunci jadwal Anda. Untuk pertanyaan cepat, hubungi fotografer di " + PHOTOGRAPHER_CONTACT.displayPhone + "."
      ],
      confirmText: "Selesai",
      hideCancel: true
    });
  }

  function handleAdminPackageSubmit(event) {
    event.preventDefault();

    const editId = el.editPackageId.value;
    const name = el.pkgName.value.trim();
    const category = el.pkgCategory.value === "wedding" ? "wedding" : "graduation";
    const price = Number(el.pkgPrice.value);
    const duration = el.pkgDuration.value.trim();
    const features = el.pkgFeatures.value
      .split(",")
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length > 0; });

    if (name.length < 3 || name.length > 70) {
      showToast("Nama paket wajib diisi (3–70 karakter).", "error");
      return;
    }
    if (!Number.isFinite(price) || price < 50000 || price > 100000000) {
      showToast("Harga paket harus antara Rp 50.000 hingga Rp 100.000.000.", "error");
      return;
    }
    if (duration.length < 2) {
      showToast("Durasi sesi wajib diisi.", "error");
      return;
    }
    if (features.length === 0) {
      showToast("Masukkan minimal satu fasilitas paket.", "error");
      return;
    }

    if (editId) {
      const target = state.packages.find(function (p) { return p.id === editId; });
      if (target) {
        target.name = name;
        target.category = category;
        target.price = price;
        target.duration = duration;
        target.features = features;
        showToast("Paket \"" + name + "\" berhasil diperbarui.", "success");
      }
    } else {
      state.packages.push({
        id: "pkg-" + Date.now(),
        name: name,
        category: category,
        price: price,
        duration: duration,
        features: features
      });
      showToast("Paket baru \"" + name + "\" ditambahkan.", "success");
    }

    saveState();
    resetPackageForm();
    renderAll();
  }

  function handleBlockDateSubmit(event) {
    event.preventDefault();
    const dateVal = el.blockDateInput.value;
    const reason = el.blockReasonInput.value.trim();

    if (!isValidDateStr(dateVal)) {
      showToast("Pilih tanggal yang valid untuk dikunci.", "error");
      return;
    }
    if (reason.length < 3) {
      showToast("Isi keterangan jadwal minimal 3 karakter.", "error");
      return;
    }
    if (getBookedDateMap().has(dateVal)) {
      showToast("Tanggal tersebut sudah berstatus terbooking.", "error");
      return;
    }

    state.manualBlocks.push({
      id: "BLK-" + Date.now(),
      date: dateVal,
      reason: reason
    });
    saveState();
    el.adminBlockDateForm.reset();
    renderAll();
    showToast("Tanggal " + formatIndoDate(dateVal) + " berhasil dikunci.", "success");
  }

  function renderAll() {
    renderStats();
    renderPackagesGrid();
    renderBookingSelect();
    updateDateAvailabilityBanner();
    renderCalendar();
    renderPublicBookedDates();
    renderUserOrders();
    renderAdminOrders();
    renderAdminPackages();
    renderAdminBookedDates();
  }

  function bindEvents() {
    const todayStr = formatDateISO(new Date());
    el.bookingDate.min = todayStr;
    el.blockDateInput.min = todayStr;

    el.btnModeUser.addEventListener("click", function () { setMode("user"); });
    el.btnModeAdmin.addEventListener("click", function () { setMode("admin"); });
    el.btnBackToUser.addEventListener("click", function () { setMode("user"); });

    el.btnMobileMenu.addEventListener("click", function () {
      const hidden = el.mobileNav.classList.toggle("gs-hidden");
      el.btnMobileMenu.setAttribute("aria-expanded", String(!hidden));
    });

    document.querySelectorAll(".gs-mobile-link").forEach(function (link) {
      link.addEventListener("click", function () {
        el.mobileNav.classList.add("gs-hidden");
        el.btnMobileMenu.setAttribute("aria-expanded", "false");
        setMode("user");
      });
    });

    document.querySelectorAll(".gs-nav-link").forEach(function (link) {
      link.addEventListener("click", function () {
        if (currentMode !== "user") setMode("user");
      });
    });

    document.querySelectorAll("[data-portfolio-filter]").forEach(function (tile) {
      tile.addEventListener("click", function () {
        setPackageFilter(tile.getAttribute("data-portfolio-filter"));
      });
    });

    document.querySelectorAll(".gs-filter-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setPackageFilter(btn.getAttribute("data-filter"));
      });
    });

    document.querySelectorAll(".gs-order-filter-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeOrderFilter = btn.getAttribute("data-order-filter") || "all";
        document.querySelectorAll(".gs-order-filter-btn").forEach(function (b) {
          b.classList.toggle("gs-filter-active", b === btn);
        });
        renderAdminOrders();
      });
    });

    el.btnCalPrev.addEventListener("click", function () {
      calendarMonth -= 1;
      if (calendarMonth < 0) {
        calendarMonth = 11;
        calendarYear -= 1;
      }
      renderCalendar();
    });

    el.btnCalNext.addEventListener("click", function () {
      calendarMonth += 1;
      if (calendarMonth > 11) {
        calendarMonth = 0;
        calendarYear += 1;
      }
      renderCalendar();
    });

    el.bookingPackage.addEventListener("change", updateSelectedPackageSummary);
    el.bookingDate.addEventListener("change", function () {
      if (isValidDateStr(el.bookingDate.value)) {
        const parts = el.bookingDate.value.split("-");
        calendarYear = Number(parts[0]);
        calendarMonth = Number(parts[1]) - 1;
      }
      updateDateAvailabilityBanner();
      renderCalendar();
    });

    el.bookingForm.addEventListener("submit", handleBookingSubmit);
    el.adminPackageForm.addEventListener("submit", handleAdminPackageSubmit);
    el.btnCancelEditPkg.addEventListener("click", resetPackageForm);
    el.adminBlockDateForm.addEventListener("submit", handleBlockDateSubmit);

    el.btnCopyPhone.addEventListener("click", function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(PHOTOGRAPHER_CONTACT.displayPhone).then(function () {
          showToast("Nomor fotografer disalin: " + PHOTOGRAPHER_CONTACT.displayPhone, "success");
        }).catch(function () {
          showToast("Nomor fotografer: " + PHOTOGRAPHER_CONTACT.displayPhone, "success");
        });
      } else {
        showToast("Nomor fotografer: " + PHOTOGRAPHER_CONTACT.displayPhone, "success");
      }
    });

    el.modalCloseBtn.addEventListener("click", closeModal);
    el.modalCancelBtn.addEventListener("click", closeModal);
    el.modalOverlay.addEventListener("click", function (e) {
      if (e.target === el.modalOverlay) closeModal();
    });
    el.modalConfirmBtn.addEventListener("click", function () {
      const handler = modalConfirmHandler;
      closeModal();
      if (handler) handler();
    });
  }

  function initScrollReveal() {
    const targets = document.querySelectorAll(".gs-reveal");
    if (!("IntersectionObserver" in window)) {
      targets.forEach(function (node) { node.classList.add("gs-revealed"); });
      return;
    }

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("gs-revealed");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });

    targets.forEach(function (node) { observer.observe(node); });
  }

  renderPhotographerInfo();
  bindEvents();
  renderAll();
  initScrollReveal();
})();
