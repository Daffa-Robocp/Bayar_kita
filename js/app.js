const STORAGE_KEY = "bayarkita_state_v1";

const state = loadState();
let currentBillCat = "pln";
let currentSppData = null;
let selectedProvider = PROVIDERS[0];
let pulsaMode = "pulsa";
let selectedNominal = 25000;
let pendingPayment = null;
let qrisTimerId = null;

function loadState() {
  const fallback = {
    balance: 1500000,
    darkMode: false,
    history: [],
    paidBills: {},
    paidSpp: {}
  };
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return raw ? { ...fallback, ...raw } : fallback;
  } catch {
    return fallback;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatIDR(num) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(num);
}

function showToast(message, type = "info") {
  const colors = {
    success: "bg-emerald-600 text-white",
    error: "bg-rose-600 text-white",
    info: "bg-slate-800 text-white"
  };
  const el = document.createElement("div");
  el.className = `px-4 py-3 rounded-xl shadow-lg text-sm font-medium ${colors[type] || colors.info}`;
  el.textContent = message;
  document.getElementById("toastContainer").appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function navigate(section) {
  document.querySelectorAll(".page-section").forEach((sec) => sec.classList.add("hidden"));
  document.getElementById(`section-${section}`).classList.remove("hidden");
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    const active = btn.dataset.nav === section;
    btn.className = `nav-btn px-3 py-2 rounded-lg text-sm font-medium ${
      active ? "bg-brand-50 dark:bg-slate-800 text-brand-700 dark:text-brand-400" : "hover:bg-slate-100 dark:hover:bg-slate-800"
    }`;
  });
  if (section === "history") renderHistory();
}

function renderBalance() {
  const formatted = formatIDR(state.balance);
  document.getElementById("navBalance").textContent = formatted;
  document.getElementById("dashBalance").textContent = formatted;
}

// --- Tagihan Umum ---
function validateBillId(cat, id) {
  if (cat === "seminar") return /^[A-Za-z0-9]{8,16}$/.test(id);
  return /^\d{8,14}$/.test(id);
}

function renderBillCard(cat, id, bill) {
  const isPaid = bill.paid || Boolean(state.paidBills[`${cat}:${id}`]);
  const total = bill.base + bill.fine;
  document.getElementById("billResult").innerHTML = `
    <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
      <div class="flex items-center justify-between">
        <div>
          <span class="text-xs uppercase font-bold text-brand-600">${cat}</span>
          <h3 class="text-lg font-bold">${bill.name} (${id})</h3>
        </div>
        <span class="px-3 py-1 rounded-full text-xs font-semibold ${isPaid ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}">
          ${isPaid ? "Lunas" : "Belum Lunas"}
        </span>
      </div>
      <div class="grid sm:grid-cols-2 gap-2 text-sm">
        <div>Periode: <strong>${bill.period}</strong></div>
        <div>Jatuh Tempo: <strong>${bill.dueDate}</strong></div>
        <div>Tagihan Pokok: <strong>${formatIDR(bill.base)}</strong></div>
        <div>Denda: <strong>${formatIDR(bill.fine)}</strong></div>
      </div>
      <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div class="text-base font-bold">Total: ${formatIDR(total)}</div>
        <button id="payBillBtn" ${isPaid ? "disabled" : ""} class="px-5 py-2.5 rounded-xl font-semibold text-sm ${
          isPaid ? "bg-slate-300 text-slate-600 cursor-not-allowed" : "bg-brand-600 hover:bg-brand-700 text-white"
        }">
          ${isPaid ? "Sudah Lunas" : "Bayar Sekarang"}
        </button>
      </div>
    </div>
  `;
  if (!isPaid) {
    document.getElementById("payBillBtn").addEventListener("click", () => {
      openPaymentModal({
        category: cat.toUpperCase(),
        title: `${cat.toUpperCase()} — ${bill.name}`,
        refId: id,
        amount: total,
        onSuccess: () => {
          state.paidBills[`${cat}:${id}`] = true;
          saveState();
          renderBillCard(cat, id, bill);
        }
      });
    });
  }
}

// --- SPP ---
function renderSppList(nim, data) {
  currentSppData = { nim, data };
  const rows = data.items.map((item) => {
    const key = `${nim}:${item.id}`;
    const isPaid = item.status === "paid" || Boolean(state.paidSpp[key]);
    return `
      <tr class="border-b border-slate-100 dark:border-slate-800">
        <td class="p-3">
          <input type="checkbox" class="spp-check rounded" data-id="${item.id}" data-amount="${item.amount}" ${isPaid ? "disabled" : ""} />
        </td>
        <td class="p-3">${item.desc}</td>
        <td class="p-3 font-medium">${formatIDR(item.amount)}</td>
        <td class="p-3">
          <span class="px-2 py-0.5 rounded-full text-xs ${isPaid ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}">
            ${isPaid ? "Lunas" : "Belum Lunas"}
          </span>
        </td>
      </tr>
    `;
  }).join("");

  document.getElementById("sppResult").innerHTML = `
    <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
      <div class="flex flex-wrap justify-between gap-2">
        <div>
          <h3 class="font-bold text-lg">${data.studentName}</h3>
          <p class="text-sm text-slate-500">NIM: ${nim} • Semester ${data.semester}</p>
        </div>
        <div class="text-right">
          <div class="text-xs text-slate-500">Total Terpilih</div>
          <div id="sppSelectedTotal" class="text-xl font-bold text-brand-600">Rp0</div>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead class="text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr><th class="p-3">Pilih</th><th class="p-3">Deskripsi</th><th class="p-3">Jumlah</th><th class="p-3">Status</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <button id="paySppBtn" type="button" class="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold">
        Bayar Cicilan Terpilih
      </button>
    </div>
  `;

  const updateTotal = () => {
    const sum = [...document.querySelectorAll(".spp-check:checked")].reduce((acc, el) => acc + Number(el.dataset.amount), 0);
    document.getElementById("sppSelectedTotal").textContent = formatIDR(sum);
    return sum;
  };

  document.querySelectorAll(".spp-check").forEach((cb) => cb.addEventListener("change", updateTotal));
  document.getElementById("paySppBtn").addEventListener("click", () => {
    const checked = [...document.querySelectorAll(".spp-check:checked")];
    if (!checked.length) return showToast("Pilih minimal satu cicilan belum lunas.", "error");
    const total = checked.reduce((acc, el) => acc + Number(el.dataset.amount), 0);
    const ids = checked.map((el) => el.dataset.id);
    openPaymentModal({
      category: "SPP",
      title: `SPP ${nim} (${ids.length} item)`,
      refId: nim,
      amount: total,
      onSuccess: () => {
        ids.forEach((id) => { state.paidSpp[`${nim}:${id}`] = true; });
        saveState();
        renderSppList(nim, data);
      }
    });
  });
}

// --- Pulsa & Data ---
function detectProvider(phone) {
  return PROVIDERS.find((p) => p.prefixes.some((pre) => phone.startsWith(pre))) || null;
}

function renderPulsaUI() {
  document.getElementById("providerGrid").innerHTML = PROVIDERS.map((p) => `
    <button type="button" data-prov="${p.id}" class="prov-btn p-3 rounded-xl border text-sm font-semibold ${
      selectedProvider.id === p.id ? "border-brand-600 bg-brand-50 dark:bg-slate-800 text-brand-700 dark:text-brand-400" : "border-slate-200 dark:border-slate-700"
    }">${p.name}</button>
  `).join("");

  document.querySelectorAll(".prov-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedProvider = PROVIDERS.find((p) => p.id === btn.dataset.prov);
      renderPulsaUI();
    });
  });

  const grid = document.getElementById("nominalGrid");
  if (pulsaMode === "pulsa") {
    document.getElementById("customNominalWrap").classList.remove("hidden");
    grid.innerHTML = PULSA_NOMINALS.map((nom) => `
      <button type="button" data-nom="${nom}" class="nom-btn p-3 rounded-xl border text-sm font-semibold ${
        selectedNominal === nom ? "border-brand-600 bg-brand-50 dark:bg-slate-800" : "border-slate-200 dark:border-slate-700"
      }">${formatIDR(nom)}</button>
    `).join("");
    grid.querySelectorAll(".nom-btn").forEach((b) => b.addEventListener("click", () => {
      selectedNominal = Number(b.dataset.nom);
      document.getElementById("customNominalInput").value = "";
      renderPulsaUI();
    }));
  } else {
    document.getElementById("customNominalWrap").classList.add("hidden");
    grid.innerHTML = DATA_PACKAGES.map((pkg) => `
      <button type="button" data-price="${pkg.price}" data-label="${pkg.label}" class="pkg-btn p-3 rounded-xl border text-left text-xs ${
        selectedNominal === pkg.price ? "border-brand-600 bg-brand-50 dark:bg-slate-800" : "border-slate-200 dark:border-slate-700"
      }"><div class="font-bold">${pkg.label}</div><div class="text-brand-600 mt-0.5">${formatIDR(pkg.price)}</div></button>
    `).join("");
    grid.querySelectorAll(".pkg-btn").forEach((b) => b.addEventListener("click", () => {
      selectedNominal = Number(b.dataset.price);
      renderPulsaUI();
    }));
  }
  updatePulsaPreview();
}

function getEffectiveNominal() {
  const custom = Number(document.getElementById("customNominalInput").value);
  if (pulsaMode === "pulsa" && custom >= 10000) return custom;
  return selectedNominal;
}

function updatePulsaPreview() {
  const phone = document.getElementById("phoneInput").value.trim();
  const price = getEffectiveNominal();
  document.getElementById("previewPhone").textContent = phone || "-";
  document.getElementById("previewProvider").textContent = selectedProvider.name;
  document.getElementById("previewProduct").textContent = pulsaMode === "pulsa" ? `Pulsa ${formatIDR(price)}` : `Paket Data`;
  document.getElementById("previewPrice").textContent = formatIDR(price);
}

// --- Modal Pembayaran (3 Metode) ---
function openPaymentModal(payment) {
  pendingPayment = payment;
  let method = "";
  const modal = document.getElementById("paymentModal");
  const body = document.getElementById("modalBody");
  document.getElementById("modalTitle").textContent = "Pilih Metode Pembayaran";

  body.innerHTML = `
    <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm">
      <div><strong>${payment.title}</strong></div>
      <div class="text-brand-600 font-bold text-base mt-0.5">${formatIDR(payment.amount)}</div>
    </div>
    <div class="grid grid-cols-3 gap-2">
      <button type="button" data-method="VA" class="method-btn p-3 rounded-xl border text-xs font-semibold">Virtual Account</button>
      <button type="button" data-method="QRIS" class="method-btn p-3 rounded-xl border text-xs font-semibold">QRIS</button>
      <button type="button" data-method="TELLER" class="method-btn p-3 rounded-xl border text-xs font-semibold">Teller / Kasir</button>
    </div>
    <div id="methodInstruction" class="p-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm hidden"></div>
    <button id="confirmPayBtn" type="button" class="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold">
      Bayar Sekarang
    </button>
  `;

  body.querySelectorAll(".method-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      method = btn.dataset.method;
      body.querySelectorAll(".method-btn").forEach((b) => b.classList.remove("border-brand-600", "bg-brand-50", "dark:bg-slate-800"));
      btn.classList.add("border-brand-600", "bg-brand-50", "dark:bg-slate-800");
      const box = document.getElementById("methodInstruction");
      box.classList.remove("hidden");
      clearInterval(qrisTimerId);

      if (method === "VA") {
        const va = "8808" + String(Math.floor(1000000000 + Math.random() * 9000000000));
        box.innerHTML = `<div class="font-semibold">BCA Virtual Account</div><div class="font-mono text-base mt-1">${va}</div><p class="text-xs text-slate-500 mt-1">Transfer sesuai nominal sebelum jatuh tempo.</p>`;
      } else if (method === "QRIS") {
        box.innerHTML = `<div class="flex flex-col items-center gap-2"><div id="qrCanvas"></div><div class="text-xs text-slate-500">Sisa waktu: <strong id="qrisTimer">05:00</strong></div></div>`;
        new QRCode(document.getElementById("qrCanvas"), { text: `BAYARKITA|${payment.refId}|${payment.amount}`, width: 140, height: 140 });
        let sec = 300;
        qrisTimerId = setInterval(() => {
          sec -= 1;
          const t = document.getElementById("qrisTimer");
          if (!t || sec <= 0) return clearInterval(qrisTimerId);
          t.textContent = `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
        }, 1000);
      } else {
        const code = "BYK-" + Math.floor(100000 + Math.random() * 900000);
        box.innerHTML = `<div class="font-semibold">Kode Teller: <span class="font-mono">${code}</span></div><p class="text-xs text-slate-500 mt-1">Loket Mitra: Alfamart, Indomaret, Kantor Pos terdekat.</p>`;
      }
    });
  });

  document.getElementById("confirmPayBtn").addEventListener("click", () => {
    if (!method) return showToast("Pilih metode pembayaran terlebih dahulu.", "error");
    if (state.balance < payment.amount) return showToast("Saldo simulasi tidak cukup. Silakan Top Up.", "error");

    const btn = document.getElementById("confirmPayBtn");
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-2"></i>Memproses pembayaran...`;

    setTimeout(() => {
      clearInterval(qrisTimerId);
      state.balance -= payment.amount;
      const trx = {
        id: "TRX-" + Date.now().toString().slice(-6),
        category: payment.category,
        title: payment.title,
        refId: payment.refId,
        method,
        amount: payment.amount,
        date: new Date().toLocaleString("id-ID")
      };
      state.history.unshift(trx);
      saveState();
      renderBalance();
      payment.onSuccess?.();
      showToast("Pembayaran berhasil!", "success");
      renderReceiptModal(trx);
    }, 1000);
  });

  modal.classList.remove("hidden");
}

function renderReceiptModal(trx) {
  document.getElementById("modalTitle").textContent = "Bukti Pembayaran (Struk)";
  document.getElementById("modalBody").innerHTML = `
    <div id="receiptContent" class="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 space-y-2 text-sm">
      <div class="text-center font-bold text-base text-brand-700">BayarKita — STRUK SAH (SIMULASI)</div>
      <div class="flex justify-between"><span>ID Transaksi</span><span class="font-mono">${trx.id}</span></div>
      <div class="flex justify-between"><span>Tanggal</span><span>${trx.date}</span></div>
      <div class="flex justify-between"><span>Kategori</span><span>${trx.category}</span></div>
      <div class="flex justify-between"><span>Detail</span><span>${trx.title}</span></div>
      <div class="flex justify-between"><span>Metode</span><span>${trx.method}</span></div>
      <div class="flex justify-between font-bold text-base pt-2 border-t"><span>Total Bayar</span><span>${formatIDR(trx.amount)}</span></div>
    </div>
    <div class="grid grid-cols-2 gap-2">
      <button id="printReceiptBtn" type="button" class="py-2.5 rounded-xl bg-slate-800 text-white text-sm font-semibold">Cetak Struk</button>
      <button id="pdfReceiptBtn" type="button" class="py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">Unduh PDF</button>
    </div>
  `;

  document.getElementById("printReceiptBtn").addEventListener("click", () => {
    document.getElementById("receiptPrintArea").innerHTML = document.getElementById("receiptContent").outerHTML;
    window.print();
  });

  document.getElementById("pdfReceiptBtn").addEventListener("click", () => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.text("BayarKita - Struk Pembayaran (Simulasi)", 14, 20);
    doc.text(`ID: ${trx.id}`, 14, 32);
    doc.text(`Detail: ${trx.title}`, 14, 42);
    doc.text(`Metode: ${trx.method}`, 14, 52);
    doc.text(`Total: ${formatIDR(trx.amount)}`, 14, 62);
    doc.save(`${trx.id}.pdf`);
  });
}

// --- Riwayat ---
function renderHistory() {
  const filter = document.getElementById("historyFilter").value;
  const rows = state.history.filter((t) => filter === "ALL" || t.category === filter);
  const tbody = document.getElementById("historyTableBody");
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="p-6 text-center text-slate-500">Belum ada transaksi.</td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map((t) => `
    <tr>
      <td class="p-3 font-mono text-xs">${t.id}</td>
      <td class="p-3"><span class="px-2 py-0.5 rounded bg-brand-50 text-brand-700 text-xs font-semibold">${t.category}</span></td>
      <td class="p-3">${t.title}</td>
      <td class="p-3">${t.method}</td>
      <td class="p-3 font-semibold">${formatIDR(t.amount)}</td>
      <td class="p-3"><button type="button" data-trx="${t.id}" class="view-trx text-brand-600 underline text-xs">Struk</button></td>
    </tr>
  `).join("");

  tbody.querySelectorAll(".view-trx").forEach((btn) => {
    btn.addEventListener("click", () => {
      const trx = state.history.find((item) => item.id === btn.dataset.trx);
      if (trx) {
        renderReceiptModal(trx);
        document.getElementById("paymentModal").classList.remove("hidden");
      }
    });
  });
}

// --- Init & Events ---
document.querySelectorAll("[data-nav]").forEach((el) => el.addEventListener("click", () => navigate(el.dataset.nav)));

document.getElementById("topupBtn").addEventListener("click", () => {
  state.balance += 500000;
  saveState();
  renderBalance();
  showToast("Top up simulasi Rp500.000 berhasil.", "success");
});

document.querySelectorAll(".cat-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    currentBillCat = btn.dataset.cat;
    document.querySelectorAll(".cat-btn").forEach((b) => b.className = "cat-btn px-4 py-2 rounded-lg text-sm font-medium bg-slate-100 dark:bg-slate-800");
    btn.className = "cat-btn px-4 py-2 rounded-lg text-sm font-medium bg-brand-600 text-white";
  });
});

document.getElementById("billForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const id = document.getElementById("billCustomerId").value.trim();
  const err = document.getElementById("billError");
  if (!validateBillId(currentBillCat, id)) {
    err.textContent = currentBillCat === "seminar" ? "Kode seminar 8–16 karakter alfanumerik." : "ID pelanggan harus 8–14 digit angka.";
    err.classList.remove("hidden");
    return;
  }
  err.classList.add("hidden");
  const btn = document.getElementById("checkBillBtn");
  btn.disabled = true;
  btn.textContent = "Mengecek...";
  setTimeout(() => {
    btn.disabled = false;
    btn.textContent = "Cek Tagihan";
    const bill = BILL_DATA[currentBillCat]?.[id];
    if (!bill) {
      document.getElementById("billResult").innerHTML = `<p class="text-sm text-rose-600">Data tagihan tidak ditemukan.</p>`;
      return;
    }
    renderBillCard(currentBillCat, id, bill);
  }, 800);
});

document.getElementById("sppNimForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const nim = document.getElementById("sppNimInput").value.trim();
  const err = document.getElementById("sppError");
  if (!/^\d{12}$/.test(nim)) {
    err.textContent = "NIM harus 12 digit angka.";
    err.classList.remove("hidden");
    return;
  }
  err.classList.add("hidden");
  const found = SPP_DATA[nim];
  if (!found) {
    document.getElementById("sppResult").innerHTML = `<p class="text-sm text-rose-600">NIM tidak terdaftar.</p>`;
    return;
  }
  renderSppList(nim, found);
});

document.getElementById("sppCodeForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const code = document.getElementById("sppCodeInput").value.trim();
  const detail = SPP_CODES[code];
  if (!detail) {
    document.getElementById("sppResult").innerHTML = `<p class="text-sm text-rose-600">Kode tagihan tidak ditemukan.</p>`;
    return;
  }
  document.getElementById("sppResult").innerHTML = `
    <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-2 text-sm">
      <div class="font-bold text-base">${code} | ${detail.desc} | Semester ${detail.semester} | ${detail.status === "paid" ? "Lunas" : "Belum Lunas"}</div>
      <div>Mahasiswa: <strong>${detail.studentName}</strong> (${detail.nim})</div>
      <div>Nominal: <strong>${formatIDR(detail.amount)}</strong></div>
    </div>
  `;
});

document.getElementById("phoneInput").addEventListener("input", (e) => {
  const phone = e.target.value.trim();
  const detected = detectProvider(phone);
  if (detected) selectedProvider = detected;
  renderPulsaUI();
});

document.getElementById("customNominalInput").addEventListener("input", updatePulsaPreview);
document.getElementById("modePulsaBtn").addEventListener("click", () => { pulsaMode = "pulsa"; renderPulsaUI(); });
document.getElementById("modeDataBtn").addEventListener("click", () => { pulsaMode = "data"; renderPulsaUI(); });

document.getElementById("pulsaForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const phone = document.getElementById("phoneInput").value.trim();
  const err = document.getElementById("phoneError");
  if (!/^08\d{8,11}$/.test(phone)) {
    err.textContent = "Nomor HP harus 10–13 digit dan diawali 08.";
    err.classList.remove("hidden");
    return;
  }
  err.classList.add("hidden");
  const price = getEffectiveNominal();
  openPaymentModal({
    category: "PULSA",
    title: `${selectedProvider.name} (${phone})`,
    refId: phone,
    amount: price
  });
});

document.getElementById("historyFilter").addEventListener("change", renderHistory);
document.getElementById("clearHistoryBtn").addEventListener("click", () => {
  state.history = [];
  saveState();
  renderHistory();
  showToast("Riwayat transaksi dihapus.", "info");
});

document.getElementById("closeModalBtn").addEventListener("click", () => {
  clearInterval(qrisTimerId);
  document.getElementById("paymentModal").classList.add("hidden");
});

document.getElementById("themeToggle").addEventListener("click", () => {
  state.darkMode = !state.darkMode;
  document.documentElement.classList.toggle("dark", state.darkMode);
  saveState();
});

// Boot
document.documentElement.classList.toggle("dark", state.darkMode);
renderBalance();
renderPulsaUI();
navigate("dashboard");