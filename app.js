"use strict";
/* ============================================================
   2027 Glow-Up & Life OS — logika aplikasi (vanilla JS)
   Data utama: database Cloudflare D1 via /api/state TANPA login (v33: insentif penjualan Jan Rp565.519, mulai Feb 20% UMK 2027 Rp603.097 belum pasti; v32: krisis gaji pertama 5 Feb/Januari tanpa XLS/SIM-Maxim geser Feb; v31: harga aktual nadasaurus.web; v30: opsi jasa web @nadasaurus.web; v29: target saving Rp2-3jt + opsi pemasukan tambahan; v28: target ketiga tabungan apartemen 1 bulan Juni/Juli; v27: pengeluaran aktual kost Rp600rb + rombak makan 3 tier (hemat Rp650rb/seimbang Rp800rb/nyaman Rp950rb, estimasi Jogja); v26: skenario agresif April; v25: checkpoint ultah 26 Apr + gap; v24: tenggat milestone Juli 2027; v23: milestone pribadi + kartu motor impian vs realistis; v22: tambah Ninja 250 (karbu/FI/SL Mono) + Yamaha R25 dicek 29 Des 2026, semua jauh di atas budget Rp8jt; v21: motor manual khusus kerja, Maxim tetap Scoopy karbu 2011; v20 target HP Rp3jt -> Motor Second Rp8jt manual kopling (laptop UT + UKT ditunda, katalog laptop disimpan), katalog motor Jogja dicek 28 Des 2026; v19 pemasukan rencana acuan kontrak XL — Insentif Kegiatan Rp2.550.000 + Insentif Penjualan target 20% UMK ±Rp603.097 yang bisa dimatikan; transport v18 bensin Rp300rb vs Trans Jogja Rp5.400 PP/hari; katalog gadget v17 tetap 16 HP + 13 laptop).
   localStorage kunci "lifeos2027.v2" hanya cache offline + antrean.
   ============================================================ */

/* ---------- Fungsi murni ETA waterfall (bisa diuji terpisah) ----------
   Alokasi berurutan: saldo sekarang menutup target pertama dulu,
   sisanya mengalir ke target berikutnya. Kekurangan kumulatif
   dibagi surplus bulanan = lama (dalam bulan) sampai tercapai,
   dihitung mengalir terus dari tanggal acuan (pemasukan harian
   seperti Maxim membuat target bisa tercapai di tengah bulan).
   Aman saat semua data 0: target 0 / surplus 0 menampilkan status
   "Menunggu data" — tidak pernah NaN/Infinity.                       */
function computeETA(saldo, surplus, targets, refDate) {
  var MONTHS = ["Januari","Februari","Maret","April","Mei","Juni","Juli",
                "Agustus","September","Oktober","November","Desember"];
  var ref = refDate ? new Date(refDate) : new Date();
  var cumulativeBefore = 0;
  return targets.map(function (t) {
    var allocated = Math.max(0, Math.min(t.amount, saldo - cumulativeBefore));
    var needCumulative = (cumulativeBefore + t.amount) - saldo;
    cumulativeBefore += t.amount;
    var etaDate = null, etaLabel = "—", months = null;
    if (!(t.amount > 0)) {
      etaLabel = "Menunggu data";
    } else if (needCumulative <= 0) {
      etaDate = ref; months = 0; etaLabel = "Sudah tercapai 🎉";
    } else if (surplus > 0) {
      months = needCumulative / surplus;
      etaDate = new Date(ref.getTime() + months * 30.4375 * 86400000);
      etaLabel = MONTHS[etaDate.getMonth()] + " " + etaDate.getFullYear();
    } else {
      etaLabel = "Menunggu data";
    }
    return {
      id: t.id, label: t.label, icon: t.icon || "🎯", amount: t.amount,
      allocated: allocated,
      pct: t.amount > 0 ? Math.min(100, allocated / t.amount * 100) : 0,
      needCumulative: Math.max(0, needCumulative),
      months: months, etaDate: etaDate, etaLabel: etaLabel
    };
  });
}

/* ---------- Util ---------- */
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function rp(n) {
  n = Math.round(Number(n) || 0);
  return (n < 0 ? "-Rp" : "Rp") + Math.abs(n).toLocaleString("id-ID");
}
function num(v) { var n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : 0; }
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
  });
}
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function todayStr(d) {
  d = d || new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
var MONTHS_ID = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
var DAYS_ID = ["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];

/* ---------- Data default ---------- */
function defaultState() {
  return {
    saldoAwal: 0,
    income: [
      { id: "salary-kegiatan", label: "Insentif Kegiatan XL", amount: 2550000 },
      { id: "salary-penjualan", label: "Insentif Penjualan XL (target)", amount: 603097 },
      { id: uid(), label: "Maxim", amount: 0 },
      { id: "extra-income", label: "Pemasukan tambahan terpilih", amount: 0 }
    ],
    expense: [
      { id: "expense-kost", label: "Kost", amount: 600000 },
      { id: "expense-makan", label: "Makan / belanja bahan", amount: 800000 },
      { id: "transport-bensin", label: "Bensin", amount: 300000 },
      { id: "expense-kuota", label: "Kuota (estimasi, belum tahu)", amount: 100000 },
      { id: "expense-skincare", label: "Skincare (estimasi, belum tahu)", amount: 150000 },
      { id: "expense-gym", label: "Gym (estimasi, mulai Mar)", amount: 0 },
      { id: "expense-lain", label: "Laundry / darurat (estimasi, belum tahu)", amount: 50000 }
    ],
    targets: [
      { id: "hp", label: "HP second Jogja (kelas Rp3 jt)", icon: "📱", amount: 3000000 },
      { id: "motor", label: "Motor Second manual kopling (maks Rp8 jt)", icon: "🏍️", amount: 8000000 },
      { id: "apartemen", label: "Tabungan Apartemen 1 Bulan (Juni/Juli)", icon: "🏢", amount: 3800000 }
    ],
    transactions: [],
    day: { date: todayStr(), waterMl: 0, foodLog: [], missions: {}, skin: {} },
    missions: [
      "Skincare pagi + sunscreen sebelum keluar",
      "Re-apply sunscreen 12.30",
      "Protein ≥115 g & kalori ≤1750 kkal",
      "Air minum 3 liter",
      "Latihan gym / jalan kaki 30 menit",
      "Rutinitas malam 21.00 + tidur cukup"
    ],
    shopping: [
      { cat: "Protein", name: "Dada ayam 1 kg", price: 0, done: false },
      { cat: "Protein", name: "Telur 1 papan (30 butir)", price: 0, done: false },
      { cat: "Protein", name: "Tempe 4 papan", price: 0, done: false },
      { cat: "Protein", name: "Tahu 2 bungkus", price: 0, done: false },
      { cat: "Protein", name: "Ikan kembung / tongkol 500 g", price: 0, done: false },
      { cat: "Karbohidrat", name: "Beras 3 kg", price: 0, done: false },
      { cat: "Karbohidrat", name: "Oatmeal 500 g", price: 0, done: false },
      { cat: "Karbohidrat", name: "Kentang 1 kg", price: 0, done: false },
      { cat: "Sayur & Buah", name: "Bayam / kangkung 3 ikat", price: 0, done: false },
      { cat: "Sayur & Buah", name: "Wortel + buncis 500 g", price: 0, done: false },
      { cat: "Sayur & Buah", name: "Pisang 1 sisir", price: 0, done: false },
      { cat: "Sayur & Buah", name: "Timun + tomat", price: 0, done: false },
      { cat: "Bumbu & Lainnya", name: "Bawang merah + putih", price: 0, done: false },
      { cat: "Bumbu & Lainnya", name: "Cabai + bumbu dapur", price: 0, done: false },
      { cat: "Bumbu & Lainnya", name: "Minyak goreng 1 L", price: 0, done: false },
      { cat: "Bumbu & Lainnya", name: "Kecap + saus sambal", price: 0, done: false }
    ].map(function (s) { s.id = uid(); return s; }),
    foods: [
      { id: uid(), name: "Nasi putih matang", kcal: 130, protein: 2.7 },
      { id: uid(), name: "Dada ayam matang", kcal: 165, protein: 31 },
      { id: uid(), name: "Tempe", kcal: 193, protein: 19 },
      { id: uid(), name: "Telur rebus", kcal: 155, protein: 13 },
      { id: uid(), name: "Pisang", kcal: 89, protein: 1.1 },
      { id: uid(), name: "Tahu", kcal: 76, protein: 8 },
      { id: uid(), name: "Ikan kembung", kcal: 167, protein: 21 },
      { id: uid(), name: "Oatmeal kering", kcal: 389, protein: 17 },
      { id: uid(), name: "Kentang rebus", kcal: 87, protein: 1.9 },
      { id: uid(), name: "Sayur tumis (campur)", kcal: 60, protein: 2 },
      { id: uid(), name: "Susu UHT", kcal: 61, protein: 3.2 },
      { id: uid(), name: "Ayam goreng (dengan kulit)", kcal: 246, protein: 27 }
    ],
    weightLog: [],
    cod: {},
    roadmap: {}, /* centangan checklist Roadmap: { "2026-12:0": true, ... } */
    roadmapAmounts: {}, /* override nominal Roadmap hasil edit pengguna (v11); kosong = plan awal */
    gadgetPick: { hp: "", hpA: "", hpB: "", laptop: "", laptopA: "", laptopB: "", motorA: "", motorB: "" },
    currentPhone: "Poco X3 NFC", /* HP pengguna sekarang: baseline upgrade kandidat HP */
    hpBudgetV14: true, /* budget HP maks Rp3jt sudah diterapkan (migrasi sekali jalan) */
    laptopBudgetV16: true, /* budget laptop maks Rp4,5jt sudah diterapkan (migrasi sekali jalan) */
    catalogVersion: 17, /* katalog gadget v17: HP 16 + laptop 13 (migrasi sekali jalan) */
    transport: { mode: "bensin", bensin: 300000, tjTarif: 5400, tjHari: 26, rowId: "transport-bensin" },
    transportV18: true, /* bensin Rp300rb + opsi Trans Jogja sudah diterapkan (migrasi sekali jalan) */
    salary: { kegiatan: 2550000, penjualanJanuari: 565519, penjualan: 603097, penjualanAktif: true, kegiatanRowId: "salary-kegiatan", penjualanRowId: "salary-penjualan" },
    salaryV19: true, /* pemasukan acuan kontrak XL sudah diterapkan (migrasi sekali jalan) */
    motorPlanV20: true, /* target motor Rp8jt ganti laptop+UKT ditunda (migrasi sekali jalan) */
    mealPlan: { tier: "seimbang", amounts: { hemat: 650000, seimbang: 800000, nyaman: 950000 }, rowId: "expense-makan" },
    expenseV27: true, /* kost aktual + rombak makan tier (migrasi sekali jalan) */
    apartmentV28: true, /* target ketiga apartemen 1 bulan (migrasi sekali jalan) */
    savingPlan: { low: 2000000, high: 3000000 },
    extraIncome: { selected: {}, amounts: {}, rowId: "extra-income" },
    savingV29: true,
    crisisV32: true, /* UMK 2027 + gaji pertama Feb (migrasi sekali jalan) */
    umkFebV33: true, /* insentif Jan lama, Feb UMK 2027 */
    reminders: { pagi: true, siang: true, malam: true, eksfo: true },
    lastFired: {},
    geminiKey: ""
  };
}

var RECIPES = [
  { cat: "sarapan", icon: "🍳", name: "Telur Orak-Arik + Oatmeal Pisang", kcal: 420, protein: 24,
    bahan: ["Telur 2 butir (±100 g)", "Oatmeal 40 g", "Pisang 100 g", "Susu UHT 150 ml"],
    langkah: ["Seduh oatmeal dengan susu panas, masukkan irisan pisang.", "Orak-arik telur dengan sedikit minyak, bumbui garam & lada.", "Sajikan bersama — kenyang lama, protein lumayan."] },
  { cat: "sarapan", icon: "🥪", name: "Roti Gandum Telur Rebus", kcal: 360, protein: 20,
    bahan: ["Roti gandum 2 lembar (±70 g)", "Telur rebus 2 butir (±100 g)", "Timun & tomat 50 g"],
    langkah: ["Rebus telur 9 menit, kupas, iris.", "Panggang roti sebentar, susun telur + sayur.", "Tambah saus sambal tipis bila suka."] },
  { cat: "siang", icon: "🍗", name: "Nasi Ayam Panggang + Tumis Sayur", kcal: 620, protein: 48,
    bahan: ["Nasi putih 180 g", "Dada ayam 150 g", "Sayur campur 120 g", "Bawang putih & kecap 1 sdm"],
    langkah: ["Marinasi ayam dengan kecap, bawang putih, lada 15 menit.", "Panggang di teflon anti lengket sampai matang (±6 mnt/sisi).", "Tumis sayur cepat, sajikan di atas nasi."] },
  { cat: "siang", icon: "🐟", name: "Nasi Ikan Kembung Sambal + Lalap", kcal: 590, protein: 42,
    bahan: ["Nasi putih 180 g", "Ikan kembung 150 g", "Timun & kemangi 80 g", "Sambal tomat 2 sdm"],
    langkah: ["Bumbui ikan garam + jeruk nipis, panggang/goreng air-fryer.", "Ulek sambal tomat segar.", "Sajikan dengan lalap — omega-3 bagus buat kulit."] },
  { cat: "malam", icon: "🍲", name: "Sup Ayam Sayur (tanpa nasi / nasi sedikit)", kcal: 380, protein: 38,
    bahan: ["Dada ayam 130 g", "Wortel & buncis 150 g", "Kentang 80 g", "Bawang putih, lada, seledri"],
    langkah: ["Rebus ayam, buang busa, masukkan sayur & kentang.", "Bumbui garam-lada, masak sampai empuk.", "Makan hangat — ringan di perut sebelum tidur."] },
  { cat: "malam", icon: "🧈", name: "Tempe Bakar Kecap + Nasi Kecil", kcal: 480, protein: 26,
    bahan: ["Tempe 120 g", "Nasi putih 120 g", "Kecap 1 sdm + bawang putih", "Sayur rebus 100 g"],
    langkah: ["Rendam tempe di kecap + bawang putih 10 menit.", "Bakar di teflon sampai kecokelatan.", "Sajikan dengan nasi kecil & sayur rebus."] },
  { cat: "camilan", icon: "🍌", name: "Pisang + Susu Protein Sederhana", kcal: 240, protein: 10,
    bahan: ["Pisang 120 g", "Susu UHT 250 ml"],
    langkah: ["Makan langsung atau blender jadi smoothie.", "Cocok habis gym / di sela orderan."] },
  { cat: "camilan", icon: "🥚", name: "Telur Rebus 2 Butir", kcal: 155, protein: 13,
    bahan: ["Telur 2 butir (±100 g)", "Garam & lada secukupnya"],
    langkah: ["Rebus 9 menit, rendam air dingin, kupas.", "Simpan di kulkas kost — camilan protein paling murah."] }
];

var SKIN = {
  pagi: ["Cuci muka — Cetaphil Gentle Cleanser", "Moisturizer tipis (Azarine) bila kulit kering", "Sunscreen Facetology 2 ruas jari, ratakan"],
  siang: ["Re-apply sunscreen Facetology (tepuk-tepuk, jangan digosok keras)"],
  malam: ["Cuci muka — Cetaphil (angkat sunscreen & debu jalanan)", "Serum Azarine (sesuai kebutuhan kulit)", "Moisturizer Azarine untuk kunci kelembapan"],
  eksfo: ["Eksfoliasi Elformula (malam ini saja, Rabu & Minggu)", "Lanjut moisturizer — skip serum aktif lain malam ini"]
};

var COD_ITEMS = [
  "IMEI cocok dengan dus / garansi, bukan HP kreditan terkunci",
  "Layar: tidak ada dead pixel, shadow, atau burn-in (cek latar putih & hitam)",
  "Baterai: health wajar, tidak drop cepat saat dipakai 10 menit",
  "Kamera depan-belakang fokus, tidak berembun/berjamur",
  "Speaker, mic, getar, tombol power & volume normal",
  "Wi-Fi, Bluetooth, GPS, sinyal SIM & data seluler jalan",
  "Port cas tidak longgar, fast charging terdeteksi",
  "Fingerprint / face unlock berfungsi, sudah di-reset & akun pemilik lama keluar",
  "Bodi: tidak ada bekas jatuh parah / layar pernah ganti (cek kerapian lem)",
  "Untuk laptop: keyboard semua tombol, engsel kokoh, SSD health, charger ori",
  "HP: cek IMEI terdaftar & sinyal semua operator jalan (waspada IMEI belum aktif), LCD ori vs bekas gantian (kerapian lem, fingerprint, warna layar)",
  "Laptop: cek resolusi layar benar FHD 1920×1080 di pengaturan (bukan HD 1366×768), CPU persis gen 8/Ryzen 5 Pro (bukan gen 7/Ryzen 3), baterai health & tahan berapa jam",
  "HP: tray microSD benar-benar ada & terbaca (dedicated/hybrid sesuai spek kandidat) + sinyal 5G muncul dengan SIM-mu — semua kandidat wajib 5G + microSD",
  "Laptop GPU: cek GPU persis di Device Manager/GPU-Z (MX250: 1D13=25W bagus, 1D52=10W lemah; Ryzen Vega sesuai spek kandidat), tes game/editing ringan 10 menit cek suhu & throttling",
  "Harga listing berubah-ubah — cek ulang harga & kondisi unit saat COD, jangan jadikan harga lama patokan mati",
  "COD di tempat ramai/terang, jangan transfer duluan ke orang tak dikenal",
  "MOTOR: STNK + BPKB asli atas nama jelas, pajak hidup/mati berapa tahun (hitung denda), plat AB/DIY lebih gampang balik nama",
  "MOTOR: nomor rangka & nomor mesin cocok persis dengan STNK/BPKB (gosok/cek fisik), bukan motor kreditan/BPKB sekolah",
  "MOTOR: kopling manual — tuas ringan, tidak selip saat gas besar di gigi tinggi, perpindahan gigi halus, tidak bunyi kasar",
  "MOTOR: rantai + gir tidak aus/melar, ban tebal & tahun produksi wajar, rem cakram/tromol pakem, shock tidak bocor",
  "MOTOR: kelistrikan — starter elektrik, lampu, sein, klakson, indikator, aki; mesin kering tidak rembes, tidak ngebul, suara halus",
  "MOTOR: test ride 10-15 menit — tarikan, getaran, handling lurus, suhu mesin; cek tangki karat & bensin bau basi",
  "MOTOR: estimasi balik nama + pajak tertunggak di luar harga unit (labeli estimasi, cek Samsat) — jangan habiskan budget Rp8jt untuk unit saja",
  "Laptop NEC VersaPro VK540C: coba keyboard layout Jepang non-backlit 10 menit, cek CPU persis 5500U vs 5650U di Task Manager, battery report (baterai ±33Wh, klaim 2–3 jam), RAM 8GB soldered tidak bisa upgrade, charger ori + port USB-C charging"
];

var REMINDERS = [
  { id: "pagi", icon: "🌅", name: "Skincare Pagi", time: "07:15", days: null,
    desc: "Cetaphil → moisturizer → sunscreen Facetology sebelum berangkat.",
    body: "Waktunya skincare pagi: cuci muka, moisturizer, sunscreen 2 ruas jari. 🌅" },
  { id: "siang", icon: "☀️", name: "Re-apply Sunscreen", time: "12:30", days: null,
    desc: "Tepuk-tepuk sunscreen lagi — matahari siang paling galak buat kulit.",
    body: "Re-apply sunscreen sekarang biar glow-up tidak kalah sama matahari. ☀️" },
  { id: "malam", icon: "🌙", name: "Rutinitas Malam", time: "21:00", days: null,
    desc: "Cuci muka, serum, moisturizer. Lalu siap-siap tidur cukup.",
    body: "Rutinitas malam: cuci muka, serum, moisturizer. Kulit pulih saat kamu tidur. 🌙" },
  { id: "eksfo", icon: "✨", name: "Eksfoliasi (Rabu & Minggu)", time: "21:00", days: [0, 3],
    desc: "Elformula malam ini saja. Skip serum aktif lain, kunci dengan moisturizer.",
    body: "Malam eksfoliasi: Elformula lalu moisturizer. Jangan dobel serum aktif. ✨" }
];

/* ---------- State & penyimpanan ---------- */
function sanitizeRoadmapAmounts(s) {
  if (!s.roadmapAmounts || typeof s.roadmapAmounts !== "object" || Array.isArray(s.roadmapAmounts)) {
    s.roadmapAmounts = {}; return s;
  }
  Object.keys(s.roadmapAmounts).forEach(function (k) {
    var v = Number(s.roadmapAmounts[k]);
    if (!isFinite(v) || v < 0) delete s.roadmapAmounts[k];
    else s.roadmapAmounts[k] = Math.round(v);
  });
  return s;
}

/* Migrasi v14 (sekali jalan): budget HP naik maks Rp3.000.000.
   Target HP lama 0/Rp2,5jt -> Rp3jt + label kelas Rp3jt, nominal
   Roadmap targetHP lama Rp2,5jt dibuang (plan baru Rp3jt), pilihan
   kandidat HP lama yang sudah tidak ada dibersihkan. Data keuangan
   lain (saldo/transaksi/target lain) TIDAK disentuh. Flag
   hpBudgetV14 membuat edit pengguna sesudahnya tidak ditimpa lagi. */
var HP_MODEL_IDS_V14 = ["infinix-gt-10-pro-5g", "realme-12-plus-5g", "samsung-a34-5g",
  "poco-m7-pro-5g", "tecno-pova-6-pro-5g", "iqoo-z9x-5g", "samsung-a25-5g",
  "tecno-pova-7-5g", "iqoo-z7x-5g", "samsung-m34-5g"];
function applyHpBudgetV14(s) {
  if (!s || s.hpBudgetV14) return false;
  s.hpBudgetV14 = true;
  if (Array.isArray(s.targets)) {
    s.targets.forEach(function (t) {
      if (t.id !== "hp") return;
      if (typeof t.label === "string") t.label = t.label.replace(/Rp2,5\s*jt/g, "Rp3 jt");
      if (!Number(t.amount) || Number(t.amount) === 2500000) t.amount = 3000000;
    });
  }
  if (s.roadmapAmounts && Number(s.roadmapAmounts.targetHP) === 2500000) delete s.roadmapAmounts.targetHP;
  if (s.gadgetPick && typeof s.gadgetPick === "object") {
    ["hpA", "hpB"].forEach(function (k) {
      if (s.gadgetPick[k] && HP_MODEL_IDS_V14.indexOf(s.gadgetPick[k]) < 0) s.gadgetPick[k] = "";
    });
  }
  return true;
}

/* Migrasi v16 (sekali jalan): budget laptop naik maks Rp4.500.000.
   Target laptop lama 0/Rp3,5jt -> Rp4,5jt + label maks Rp4,5jt,
   nominal Roadmap targetLaptop lama Rp3,5jt dibuang (plan baru
   Rp4,5jt). Data lain tidak disentuh; flag laptopBudgetV16 membuat
   edit pengguna sesudahnya tidak ditimpa lagi. */
function applyLaptopBudgetV16(s) {
  if (!s || s.laptopBudgetV16) return false;
  s.laptopBudgetV16 = true;
  if (Array.isArray(s.targets)) {
    s.targets.forEach(function (t) {
      if (t.id !== "laptop") return;
      if (typeof t.label === "string") t.label = t.label.replace(/kelas Rp3,5\s*jt/g, "maks Rp4,5 jt");
      if (!Number(t.amount) || Number(t.amount) === 3500000) t.amount = 4500000;
    });
  }
  if (s.roadmapAmounts && Number(s.roadmapAmounts.targetLaptop) === 3500000) delete s.roadmapAmounts.targetLaptop;
  return true;
}

/* Migrasi katalog v17 (sekali jalan, catalogVersion naik satu ke 17):
   katalog statis bertambah HP +3 (total 16) & laptop +3 (total 13)
   dari deep research 24 Des 2026. Migrasi ini HANYA menaikkan
   catalogVersion dan membersihkan pilihan gadget yang id-nya sudah
   tidak ada; editan pengguna (target/nominal/pilihan valid/data
   keuangan) TIDAK ditimpa. Dipanggil sebelum pengisian default agar
   state lama tanpa catalogVersion terdeteksi. */
var GADGET_IDS_V17 = ["infinix-gt-10-pro-5g","realme-12-plus-5g","samsung-a34-5g",
  "poco-m7-pro-5g","tecno-pova-6-pro-5g","iqoo-z9x-5g","samsung-a25-5g",
  "tecno-pova-7-5g","iqoo-z7x-5g","samsung-m34-5g","oppo-reno-11f-5g",
  "redmi-note-14-5g","vivo-v30e-5g","samsung-galaxy-m54-5g","realme-15t-5g",
  "oppo-a6-pro-5g","thinkpad-x390","thinkpad-l480","dell-latitude-7490",
  "thinkpad-x395","thinkpad-x280","thinkpad-l490","thinkpad-x13-gen2-amd",
  "thinkpad-l14-gen1-amd","hp-elitebook-745-g6","acer-aspire5-a514-52g-mx250",
  "nec-versapro-vk540c","acer-aspire5-a515-45","thinkpad-e14-gen4-amd"];
function applyCatalogV17(s) {
  if (!s || typeof s !== "object" || Number(s.catalogVersion) >= 17) return false;
  s.catalogVersion = 17;
  if (s.gadgetPick && typeof s.gadgetPick === "object") {
    ["hp","hpA","hpB","laptop","laptopA","laptopB"].forEach(function (k) {
      if (s.gadgetPick[k] && GADGET_IDS_V17.indexOf(s.gadgetPick[k]) < 0) s.gadgetPick[k] = "";
    });
  }
  return true;
}

/* ---------- Transport v18: bensin vs Trans Jogja (satu sumber) ----------
   state.transport adalah satu-satunya sumber nominal transport:
   mode aktif ("bensin" | "tj"), bensin/bln, tarif Trans Jogja
   pulang-pergi per hari, dan hari kerja/bln. Biaya TJ/bln turunan
   tarif x hari (default Rp5.400 x 26 = Rp140.400); selisih hemat
   vs bensin default Rp300.000 - Rp140.400 = Rp159.600.
   Baris pengeluaran transport di Keuangan SELALU = biaya mode aktif
   (label Bensin / Trans Jogja), jadi surplus & ETA Keuangan/Dashboard
   mengikuti mode terpilih. Kartu Transport tampil di Roadmap DAN
   Keuangan; edit di mana pun mengubah state.transport yang sama. */
var TRANSPORT_DEFAULT = { mode: "bensin", bensin: 300000, tjTarif: 5400, tjHari: 26 };
function sanitizeTransport(s) {
  if (!s.transport || typeof s.transport !== "object" || Array.isArray(s.transport)) s.transport = {};
  var t = s.transport, d = TRANSPORT_DEFAULT;
  if (t.mode !== "bensin" && t.mode !== "tj") t.mode = d.mode;
  ["bensin", "tjTarif"].forEach(function (k) {
    var v = Number(t[k]);
    t[k] = isFinite(v) && v >= 0 ? Math.round(v) : d[k];
  });
  var h = Number(t.tjHari);
  t.tjHari = isFinite(h) && h >= 0 ? Math.min(31, Math.round(h)) : d.tjHari;
  if (typeof t.rowId !== "string") t.rowId = "";
  return t;
}
function tjMonthlyCost(t) { t = t || sanitizeTransport(state); return t.tjTarif * t.tjHari; }
function transportActiveCost(t) {
  t = t || sanitizeTransport(state);
  return t.mode === "tj" ? tjMonthlyCost(t) : t.bensin;
}
function transportRowOf(s) {
  if (!Array.isArray(s.expense)) return null;
  var t = (s.transport && typeof s.transport === "object") ? s.transport : {};
  var byId = t.rowId ? s.expense.filter(function (r) { return r.id === t.rowId; })[0] : null;
  if (byId) return byId;
  return s.expense.filter(function (r) {
    return /bensin|trans\s*jogja|transport/i.test(String(r.label || ""));
  })[0] || null;
}
function isTransportRow(kind, row) {
  return kind === "expense" && !!row && transportRowOf(state) === row;
}
/* Samakan baris pengeluaran transport dengan mode aktif. Membuat
   barisnya bila belum ada (mis. state lama tanpa baris bensin). */
function syncTransportRow(s) {
  var t = sanitizeTransport(s);
  if (!Array.isArray(s.expense)) return null;
  var row = transportRowOf(s);
  if (!row) {
    row = { id: t.rowId || "transport-bensin", label: "Bensin", amount: 0 };
    s.expense.push(row);
  }
  t.rowId = row.id;
  row.label = t.mode === "tj" ? "Trans Jogja" : "Bensin";
  row.amount = transportActiveCost(t);
  return row;
}
/* Migrasi v18 (sekali jalan, flag transportV18): bensin naik dari
   Rp250.000 menjadi Rp300.000/bln + opsi Trans Jogja. Nilai lama
   persis 0 / Rp250.000 (default lama / data yang masih 0) dinaikkan
   ke Rp300.000; editan pengguna lain (mis. bensin Rp275.000)
   DIPERTAHANKAN sebagai nominal bensinnya. Override Roadmap
   pengeluaranPlan lama dikonversi ke pengeluaranLain (= total lama
   - bensin lama Rp250.000) agar pengeluaran plan turunan baru =
   pengeluaranLain + transport aktif, sehingga surplus roadmap ikut
   menyesuaikan (+Rp50.000 di mode bensin). Data keuangan lain
   (saldo/transaksi/target/pemasukan/pengeluaran lain) tidak
   disentuh. Dipanggil SEBELUM default diisi agar flag state lama
   terdeteksi; flag membuat edit sesudahnya tidak ditimpa lagi. */
function applyTransportV18(s) {
  if (!s || typeof s !== "object" || s.transportV18) return false;
  s.transportV18 = true;
  var oldT = (s.transport && typeof s.transport === "object" && !Array.isArray(s.transport)) ? s.transport : null;
  var row = transportRowOf(s);
  var bensin = null;
  if (oldT && isFinite(Number(oldT.bensin))) bensin = Number(oldT.bensin);
  else if (s.roadmapAmounts && isFinite(Number(s.roadmapAmounts.bensin))) bensin = Number(s.roadmapAmounts.bensin);
  else if (row && isFinite(Number(row.amount))) bensin = Number(row.amount);
  if (bensin === null || bensin === 0 || bensin === 250000) bensin = 300000;
  s.transport = {
    mode: oldT && oldT.mode === "tj" ? "tj" : "bensin",
    bensin: Math.max(0, Math.round(bensin)),
    tjTarif: oldT && isFinite(Number(oldT.tjTarif)) && Number(oldT.tjTarif) >= 0 ? Math.round(Number(oldT.tjTarif)) : 5400,
    tjHari: oldT && isFinite(Number(oldT.tjHari)) && Number(oldT.tjHari) >= 0 ? Math.min(31, Math.round(Number(oldT.tjHari))) : 26,
    rowId: row ? row.id : "transport-bensin"
  };
  if (s.roadmapAmounts && typeof s.roadmapAmounts === "object") {
    delete s.roadmapAmounts.bensin;
    if (s.roadmapAmounts.pengeluaranPlan !== undefined) {
      var totalLama = Number(s.roadmapAmounts.pengeluaranPlan);
      if (isFinite(totalLama) && totalLama !== 1711107) {
        s.roadmapAmounts.pengeluaranLain = Math.max(0, Math.round(totalLama) - 250000);
      }
      delete s.roadmapAmounts.pengeluaranPlan;
    }
  }
  syncTransportRow(s);
  return true;
}

/* ---------- Pemasukan acuan kontrak v19 (satu sumber) ----------
   state.salary: Insentif Kegiatan Rp2.550.000/bln (dibayar tgl 5
   bulan berikutnya, prorata bila tidak full) + Insentif Penjualan
   bila target tercapai: kerja Januari asumsi lama Rp565.519
   (20% UMK 2026), mulai kerja Februari 20% UMK Kota Jogja 2027
   (Rp3.015.487 -> Rp603.097), dibayar tgl 15 bulan berikutnya.
   Kenaikan Februari TIDAK dijamin sampai perusahaan memakai UMK
   2027 — bukti insentif Februari cair 15 Maret —
   bisa dimatikan untuk skenario tanpa insentif penjualan).
   Total rencana default Rp3.153.097/bln menggantikan asumsi lama
   Rp3.175.387. Baris pemasukan Keuangan SELALU = komponen aktif,
   jadi surplus & ETA mengikuti skenario terpilih + mode transport.
   Nominal ini RENCANA proyeksi: saldo aktual tidak berubah sampai
   pengguna tap Catat per komponen saat uang benar-benar cair.
   BPJS (Ketenagakerjaan BPU Rp16.800 + Kesehatan Mandiri Kelas 2
   Rp100.000 = Rp116.800) ditanggung perusahaan — info saja, bukan
   pemasukan/pengeluaran. Kontrak 22 Des 2026-21 Mar 2027, 26 hari
   kerja; Perpanjangan berpeluang bila target insentif tercapai selama 3 bulan pertama; Apr-Jun 2027 bergantung perpanjangan itu. */
var SALARY_DEFAULT = { kegiatan: 2550000, penjualanJanuari: 565519, penjualan: 603097, penjualanAktif: true };
function sanitizeSalary(s) {
  if (!s.salary || typeof s.salary !== "object" || Array.isArray(s.salary)) s.salary = {};
  var t = s.salary, d = SALARY_DEFAULT;
  ["kegiatan", "penjualanJanuari", "penjualan"].forEach(function (k) {
    var v = Number(t[k]);
    t[k] = isFinite(v) && v >= 0 ? Math.round(v) : d[k];
  });
  if (typeof t.penjualanAktif !== "boolean") t.penjualanAktif = d.penjualanAktif;
  if (typeof t.kegiatanRowId !== "string") t.kegiatanRowId = "";
  if (typeof t.penjualanRowId !== "string") t.penjualanRowId = "";
  return t;
}
function salaryTotal(t) {
  t = t || sanitizeSalary(state);
  return t.kegiatan + (t.penjualanAktif ? t.penjualan : 0);
}
function salaryRowOf(s, which) {
  if (!Array.isArray(s.income)) return null;
  var t = (s.salary && typeof s.salary === "object") ? s.salary : {};
  var id = which === "kegiatan" ? t.kegiatanRowId : t.penjualanRowId;
  var byId = id ? s.income.filter(function (r) { return r.id === id; })[0] : null;
  if (byId) return byId;
  var re = which === "kegiatan" ? /insentif\s*kegiatan/i : /insentif\s*penjualan/i;
  return s.income.filter(function (r) { return re.test(String(r.label || "")); })[0] || null;
}
function salaryRowKind(kind, row) {
  if (kind !== "income" || !row) return null;
  if (salaryRowOf(state, "kegiatan") === row) return "kegiatan";
  if (salaryRowOf(state, "penjualan") === row) return "penjualan";
  return null;
}
function syncSalaryRows(s) {
  var t = sanitizeSalary(s);
  if (!Array.isArray(s.income)) return null;
  var keg = salaryRowOf(s, "kegiatan"), pen = salaryRowOf(s, "penjualan");
  if (!keg) { keg = { id: t.kegiatanRowId || "salary-kegiatan", label: "", amount: 0 }; s.income.unshift(keg); }
  if (!pen) {
    pen = { id: t.penjualanRowId || "salary-penjualan", label: "", amount: 0 };
    s.income.splice(s.income.indexOf(keg) + 1, 0, pen);
  }
  t.kegiatanRowId = keg.id; t.penjualanRowId = pen.id;
  keg.label = "Insentif Kegiatan XL"; keg.amount = t.kegiatan;
  pen.label = "Insentif Penjualan XL (target)";
  pen.amount = t.penjualanAktif ? t.penjualan : 0;
  return { kegiatan: keg, penjualan: pen };
}
/* Migrasi v19 (sekali jalan, flag salaryV19): asumsi gaji lama
   Rp3.175.387 diganti komponen kontrak. Baris "Gaji XL" lama
   (0 / Rp3.175.387 / override roadmap gajiXL lama) menjadi dua
   baris komponen; editan gaji lain yang sudah diisi pengguna
   dipertahankan sebagai totalnya (kegiatan = editan - penjualan
   default, penjualan aktif) agar total rencana tidak berubah
   diam-diam. Override roadmap gajiXL dibuang (kini turunan).
   Saldo/transaksi/target/pengeluaran TIDAK disentuh. */
function applySalaryV19(s) {
  if (!s || typeof s !== "object" || s.salaryV19) return false;
  s.salaryV19 = true;
  var oldT = (s.salary && typeof s.salary === "object" && !Array.isArray(s.salary)) ? s.salary : null;
  var gajiRow = Array.isArray(s.income) ? s.income.filter(function (r) {
    return /gaji/i.test(String(r.label || "")) && /xl/i.test(String(r.label || ""));
  })[0] : null;
  var edited = null;
  if (s.roadmapAmounts && isFinite(Number(s.roadmapAmounts.gajiXL))) edited = Number(s.roadmapAmounts.gajiXL);
  else if (gajiRow && isFinite(Number(gajiRow.amount)) && Number(gajiRow.amount) > 0) edited = Number(gajiRow.amount);
  var kegiatan = SALARY_DEFAULT.kegiatan, penjualan = SALARY_DEFAULT.penjualan, aktif = true;
  if (oldT && isFinite(Number(oldT.kegiatan))) kegiatan = Math.max(0, Math.round(Number(oldT.kegiatan)));
  if (oldT && isFinite(Number(oldT.penjualan))) penjualan = Math.max(0, Math.round(Number(oldT.penjualan)));
  if (oldT && typeof oldT.penjualanAktif === "boolean") aktif = oldT.penjualanAktif;
  if (!oldT && edited !== null && edited !== 0 && edited !== 3175387) {
    kegiatan = Math.max(0, Math.round(edited) - penjualan);
  }
  s.salary = { kegiatan: kegiatan, penjualanJanuari: (oldT && isFinite(Number(oldT.penjualanJanuari))) ? Math.max(0, Math.round(Number(oldT.penjualanJanuari))) : SALARY_DEFAULT.penjualanJanuari, penjualan: penjualan, penjualanAktif: aktif,
    kegiatanRowId: gajiRow ? gajiRow.id : "salary-kegiatan", penjualanRowId: "salary-penjualan" };
  if (s.roadmapAmounts && typeof s.roadmapAmounts === "object") delete s.roadmapAmounts.gajiXL;
  syncSalaryRows(s);
  return true;
}

/* Migrasi v20 (sekali jalan, flag motorPlanV20): rencana berubah —
   Target 1 HP Rp3jt -> Target 2 Motor Second Rp8jt. Laptop UT +
   UKT UT DITUNDA: dikeluarkan dari waterfall aktif (katalog laptop
   tetap disimpan, ditandai ditunda di Roadmap/Gadget), bukan
   dihapus permanen. Target custom pengguna selain hp/laptop/ukt
   dipertahankan setelah motor. Edit target motor sesudahnya tidak
   ditimpa. Saldo/transaksi tidak disentuh. */
function applyMotorPlanV20(s) {
  if (!s || typeof s !== "object" || s.motorPlanV20) return false;
  s.motorPlanV20 = true;
  if (Array.isArray(s.targets)) {
    var hp = s.targets.filter(function (t) { return t.id === "hp"; })[0] ||
      { id: "hp", label: "HP second Jogja (kelas Rp3 jt)", icon: "📱", amount: 3000000 };
    var motor = s.targets.filter(function (t) { return t.id === "motor"; })[0] ||
      { id: "motor", label: "Motor Second manual kopling (maks Rp8 jt)", icon: "🏍️", amount: 8000000 };
    var custom = s.targets.filter(function (t) {
      return ["hp", "laptop", "ukt", "motor", "apartemen"].indexOf(t.id) < 0;
    });
    s.targets = [hp, motor].concat(custom);
  }
  if (s.roadmapAmounts && typeof s.roadmapAmounts === "object") {
    delete s.roadmapAmounts.targetLaptop;
    delete s.roadmapAmounts.targetUKT;
  }
  if (!s.gadgetPick || typeof s.gadgetPick !== "object") s.gadgetPick = {};
  if (typeof s.gadgetPick.motorA !== "string") s.gadgetPick.motorA = "";
  if (typeof s.gadgetPick.motorB !== "string") s.gadgetPick.motorB = "";
  return true;
}


/* ---------- Pengeluaran aktual + rombak makan v27 ----------
   Kost aktual Rp600.000, bensin Rp300.000. Makan Rp350.000/bln
   (±Rp11.600/hari) terlalu ketat untuk protein 105-130g, jadi
   dirombak jadi 3 tier editable berbasis keranjang belanja
   estimasi harga Jogja (bukan harga presisi): hemat Rp650.000,
   seimbang enak Rp800.000 (default/rekomendasi), nyaman
   Rp950.000. Kuota/skincare/laundry = estimasi "belum tahu"
   editable, gym estimasi mulai Mar. */
var MEAL_DEFAULT = { tier: "seimbang", amounts: { hemat: 650000, seimbang: 800000, nyaman: 950000 } };
function sanitizeMealPlan(s) {
  if (!s.mealPlan || typeof s.mealPlan !== "object" || Array.isArray(s.mealPlan)) s.mealPlan = {};
  var m = s.mealPlan;
  if (!m.amounts || typeof m.amounts !== "object") m.amounts = {};
  ["hemat", "seimbang", "nyaman"].forEach(function (k) {
    var v = Number(m.amounts[k]);
    m.amounts[k] = isFinite(v) && v >= 0 ? Math.round(v) : MEAL_DEFAULT.amounts[k];
  });
  if (["hemat", "seimbang", "nyaman"].indexOf(m.tier) < 0) m.tier = MEAL_DEFAULT.tier;
  if (typeof m.rowId !== "string") m.rowId = "";
  return m;
}
function mealAmount(s) { var m = sanitizeMealPlan(s || state); return m.amounts[m.tier]; }
function expenseRowOf(s, re) {
  return Array.isArray(s.expense) ? s.expense.filter(function (r) { return re.test(String(r.label || "")); })[0] || null : null;
}
function syncMealRow(s) {
  var m = sanitizeMealPlan(s);
  if (!Array.isArray(s.expense)) return null;
  var row = (m.rowId && s.expense.filter(function (r) { return r.id === m.rowId; })[0]) ||
    expenseRowOf(s, /makan|belanja bahan/i);
  if (!row) { row = { id: m.rowId || "expense-makan", label: "Makan / belanja bahan", amount: 0 }; s.expense.splice(1, 0, row); }
  m.rowId = row.id; row.amount = m.amounts[m.tier];
  return row;
}
/* Migrasi v27 sekali jalan: kost 0/Rp650rb -> Rp600rb aktual;
   makan 0/Rp350rb/Rp861.107 -> tier seimbang Rp800rb; kuota/
   skincare/laundry 0 -> estimasi belum tahu. Editan custom lain
   dipertahankan (makan custom jadi nominal tier seimbang). */
function applyExpenseV27(s) {
  if (!s || typeof s !== "object" || s.expenseV27) return false;
  s.expenseV27 = true;
  if (!Array.isArray(s.expense)) s.expense = [];
  function ensure(re, id, label, amount, replaceVals) {
    var row = expenseRowOf(s, re);
    if (!row) { row = { id: id, label: label, amount: amount }; s.expense.push(row); return row; }
    if (replaceVals.indexOf(Number(row.amount) || 0) >= 0) row.amount = amount;
    if (/estimasi/.test(label) && !/estimasi/i.test(row.label)) row.label = label;
    return row;
  }
  ensure(/^kost/i, "expense-kost", "Kost", 600000, [0, 650000]);
  var makanRow = expenseRowOf(s, /makan|belanja bahan/i);
  var makanCustom = makanRow && [0, 350000, 861107, 800000].indexOf(Number(makanRow.amount) || 0) < 0
    ? Math.round(Number(makanRow.amount)) : null;
  s.mealPlan = { tier: "seimbang",
    amounts: { hemat: 650000, seimbang: makanCustom !== null ? makanCustom : 800000, nyaman: 950000 },
    rowId: makanRow ? makanRow.id : "expense-makan" };
  ensure(/kuota/i, "expense-kuota", "Kuota (estimasi, belum tahu)", 100000, [0]);
  ensure(/^skincare/i, "expense-skincare", "Skincare (estimasi, belum tahu)", 150000, [0]);
  ensure(/gym/i, "expense-gym", "Gym (estimasi, mulai Mar)", 0, []);
  ensure(/laundry|lain-lain|darurat/i, "expense-lain", "Laundry / darurat (estimasi, belum tahu)", 50000, [0]);
  if (s.roadmapAmounts && typeof s.roadmapAmounts === "object") {
    ["kost", "makan", "kuota", "skincareRutin", "laundryDarurat", "pengeluaranLain"].forEach(function (k) {
      delete s.roadmapAmounts[k];
    });
  }
  syncMealRow(s);
  return true;
}


/* Migrasi v28: target ketiga Tabungan Apartemen 1 Bulan setelah
   motor. Estimasi sewa studio Jogja Rp2,3-4,5jt/bln (umum
   Rp3-3,5jt termasuk IPL di Student Castle dkk, dicek 29 Des
   2026 via listing Travelio) + deposit refundable ±Rp300rb ->
   default editable Rp3.800.000. Target custom dipertahankan. */
function applyApartmentV28(s) {
  if (!s || typeof s !== "object" || s.apartmentV28) return false;
  s.apartmentV28 = true;
  if (Array.isArray(s.targets) && !s.targets.filter(function (t) { return t.id === "apartemen"; })[0]) {
    var idx = s.targets.map(function (t) { return t.id; }).indexOf("motor");
    var apt = { id: "apartemen", label: "Tabungan Apartemen 1 Bulan (Juni/Juli)", icon: "🏢", amount: 3800000 };
    if (idx >= 0) s.targets.splice(idx + 1, 0, apt); else s.targets.push(apt);
  }
  return true;
}


/* ---------- Target saving + opsi pemasukan tambahan v29 ---------- */
var EXTRA_OPTIONS = [
  { id: "nadasaurus-web", name: "🌐 Jasa website @nadasaurus.web (vibe coding)", est: 968500, range: "harga aktual promo: 1 klien Paket 1 Rp968.500, bisa nol bila belum ada konsumen",
    detail: "Harga aktual dari postingan publik @nadasaurus.web 27–29 Des 2026: Website UMKM Jogja katalog + order WhatsApp mulai Rp1,49jt, jadi 3–5 hari kerja, domain atas nama usaha, DM 'WEB'. Promo akhir tahun −35% s.d. 31 Des 2026: Paket 1 katalog+WA Rp968.500 · Paket 2 toko online+QRIS Rp1.943.500 · Paket 3 automasi booking/antri/stok Rp2.918.500, DP 50% pelunasan setelah jadi, demo.nadasaurus.my.id, DM 'PROMO'. 1 klien Paket 1 promo ≈ menutup gap saving menetap ke Rp2jt (±Rp497rb) hampir 2 bulan dan sangat membantu lubang Januari. Portfolio: Vibe Coding Studio + Life OS. Cara konsumen pertama: outreach UMKM Jogja dengan mockup demo gratis, posting proses di IG/TikTok, marketplace jasa. Modal domain ±Rp150rb/thn bila perlu, hosting Cloudflare gratis. Risiko waktu revisi vs kerja 26 hari; belum ada konsumen = penghasilan saat ini Rp0, bukan janji." },
  { id: "shopee-affiliate", name: "🛍️ Shopee Affiliate", est: 300000, range: "estimasi pemula Rp0–500rb/bln, bisa nol",
    detail: "Modal Rp0, malam hari dari HP, tanpa minimum follower; perlu KTP/NPWP, komisi s.d. ±4% + Komisi XTRA penjual (Live/Video dibatasi Rp10rb/pesanan). Risiko: butuh audiens/konten konsisten, penghasilan tidak pasti. Hindari promosi produk telekomunikasi kompetitor XL." },
  { id: "tiktok-affiliate", name: "🎵 TikTok Shop Affiliate", est: 300000, range: "estimasi pemula Rp0–500rb/bln, bisa nol",
    detail: "Modal Rp0, konten malam/weekend; syarat ±600 follower + aktif unggah 28 hari terakhir, komisi ditetapkan penjual. Risiko sama: tidak pasti, jangan promosi produk kompetitor XL." },
  { id: "freelance-hp", name: "🎬 Edit video / desain dari HP", est: 500000, range: "estimasi Rp300rb–1jt/bln bila dapat klien",
    detail: "Modal Rp0–100rb (aplikasi), malam/weekend, tidak bentrok kerja 08.00–17.00. Perlu belajar + portofolio; klien pertama paling susah. Legal dan tidak konflik kontrak selama bukan promosi kompetitor XL." },
  { id: "jualan-online", name: "📦 Jualan online non-telekomunikasi", est: 300000, range: "estimasi Rp0–500rb/bln, bisa rugi stok",
    detail: "Dropship/reseller modal Rp0–500rb, packing malam. Risiko stok mati/retur. DILARANG jual produk kompetitor XL tanpa izin tertulis sesuai kontrak." },
  { id: "kurir-weekend", name: "🚚 Kurir/delivery part-time weekend", est: 500000, range: "estimasi Rp500rb–1,5jt/bln bila ada lowongan cocok",
    detail: "SPX/kurir lokal umumnya minta KTP, SIM C, STNK aktif, motor layak. Jadwal gudang sering bentrok kerja 08.00–17.00 26 hari — hanya masuk akal shift weekend/libur, cek lowongan Jogja dulu. Bensin+perawatan Scoopy mengurangi bersihnya." },
  { id: "ojol-lain", name: "🚫 Gojek / Grab / ShopeeFood", est: 0, range: "tidak bisa dengan Scoopy 2011",
    detail: "Batas umur motor umumnya maks 8 tahun / minimal keluaran 2018 (Gojek resmi: maks 8 tahun, bukan tipe sport) — Scoopy karbu 2011 kemungkinan besar ditolak. Maxim tetap jalur ojol yang longgar (minimal ±2010). Motor sport impian pun tipe sport tidak diterima GoRide.", disabled: true }
];
function sanitizeExtraIncome(s) {
  if (!s.extraIncome || typeof s.extraIncome !== "object") s.extraIncome = {};
  var e = s.extraIncome;
  if (!e.selected || typeof e.selected !== "object") e.selected = {};
  if (!e.amounts || typeof e.amounts !== "object") e.amounts = {};
  EXTRA_OPTIONS.forEach(function (o) {
    var v = Number(e.amounts[o.id]);
    e.amounts[o.id] = isFinite(v) && v >= 0 ? Math.round(v) : o.est;
    e.selected[o.id] = !!e.selected[o.id] && !o.disabled;
  });
  if (typeof e.rowId !== "string") e.rowId = "";
  if (!s.savingPlan || typeof s.savingPlan !== "object") s.savingPlan = {};
  ["low", "high"].forEach(function (k, i) {
    var v = Number(s.savingPlan[k]);
    s.savingPlan[k] = isFinite(v) && v >= 0 ? Math.round(v) : (i === 0 ? 2000000 : 3000000);
  });
  return e;
}
function extraMonthly(s) {
  var e = sanitizeExtraIncome(s || state);
  return EXTRA_OPTIONS.reduce(function (a, o) { return a + (e.selected[o.id] ? e.amounts[o.id] : 0); }, 0);
}
function syncExtraRow(s) {
  var e = sanitizeExtraIncome(s);
  if (!Array.isArray(s.income)) return null;
  var row = (e.rowId && s.income.filter(function (r) { return r.id === e.rowId; })[0]) ||
    s.income.filter(function (r) { return /pemasukan tambahan/i.test(String(r.label || "")); })[0];
  if (!row) { row = { id: e.rowId || "extra-income", label: "Pemasukan tambahan terpilih", amount: 0 }; s.income.push(row); }
  e.rowId = row.id; row.amount = extraMonthly(s);
  return row;
}
function applySavingV29(s) {
  if (!s || typeof s !== "object" || s.savingV29) return false;
  s.savingV29 = true;
  if (!s.savingPlan) s.savingPlan = { low: 2000000, high: 3000000 };
  if (!s.extraIncome) s.extraIncome = { selected: {}, amounts: {}, rowId: "extra-income" };
  syncExtraRow(s);
  return true;
}

/* Migrasi v32 sekali jalan: (1) insentif penjualan default lama
   persis Rp565.519 (UMK 2026) -> Rp603.097 (20% UMK Jogja 2027
   Rp3.015.487, mulai kerja Januari; belum pasti sampai perusahaan
   memakai UMK 2027, bukti cair 15 Feb). Editan custom dipertahankan.
   (2) Krisis 2 Jan 2027: iServis tidak cair, pembukuan XLS tutup
   tgl 20 sedangkan masuk kerja 25 Des -> Januari TANPA pemasukan
   XLS, gaji pertama 5 Feb (kegiatan) / 15 Feb (penjualan bila
   target), SIM/Maxim geser setelah 5 Feb. Override dana awal lama
   persis (prorata Rp759.535 / iServis Rp510.000) dibuang; saldo
   rencana mulai = uang tersisa Rp60.000 editable, tunggakan kost
   ±Rp500.000 editable dibayar Februari sekalian Januari.
   Saldo aktual/transaksi TIDAK dicatat palsu. */
function applyCrisisV32(s) {
  if (!s || typeof s !== "object" || s.crisisV32) return false;
  s.crisisV32 = true;
  if (s.salary && typeof s.salary === "object" && Number(s.salary.penjualan) === 565519) {
    s.salary.penjualan = 603097;
  }
  if (Array.isArray(s.income)) s.income.forEach(function (r) {
    if (/insentif\s*penjualan/i.test(String(r.label || "")) && Number(r.amount) === 565519) r.amount = 603097;
  });
  if (s.roadmapAmounts && typeof s.roadmapAmounts === "object") {
    if (Number(s.roadmapAmounts.prorateXL) === 759535) delete s.roadmapAmounts.prorateXL;
    if (Number(s.roadmapAmounts.sisaIServis) === 510000) delete s.roadmapAmounts.sisaIServis;
  }
  if (s.salary && typeof s.salary === "object") syncSalaryRows(s);
  return true;
}

var LS_KEY = "lifeos2027.v2"; /* kunci baru: data lama tidak dimuat, mulai dari 0 */
var state = loadState();
/* Migrasi v33 sekali jalan: UMK 2027 kemungkinan baru berlaku
   Februari. Insentif kerja Januari tetap Rp565.519 (cair 15 Feb),
   mulai kerja Februari Rp603.097 (cair 15 Mar, belum pasti).
   Hanya isi field Januari bila belum ada; editan custom aman. */
function applyUmkFebV33(s) {
  if (!s || typeof s !== "object" || s.umkFebV33) return;
  if (!s.salary || typeof s.salary !== "object") s.salary = {};
  if (!isFinite(Number(s.salary.penjualanJanuari))) s.salary.penjualanJanuari = 565519;
  s.umkFebV33 = true;
}
function loadState() {
  try {
    var raw = localStorage.getItem(LS_KEY);
    if (!raw) return defaultState();
    var s = JSON.parse(raw), d = defaultState();
    applyCatalogV17(s); applyTransportV18(s); applySalaryV19(s); applyMotorPlanV20(s); applyExpenseV27(s); applyApartmentV28(s); applySavingV29(s); applyCrisisV32(s); applyUmkFebV33(s); /* sebelum default diisi, agar state lama terdeteksi */
    for (var k in d) if (s[k] === undefined) s[k] = d[k];
    /* Migrasi v7: Kebutuhan Bahan kini daftar statis saja — buang state
       bahan lama (harga/edit/sinkron v6) agar tidak error & tidak dipakai. */
    if (!s.gadgetPick || typeof s.gadgetPick !== "object") s.gadgetPick = d.gadgetPick;
    if (!s.currentPhone) s.currentPhone = d.currentPhone;
    if (!s.roadmap || typeof s.roadmap !== "object" || Array.isArray(s.roadmap)) s.roadmap = {};
    sanitizeRoadmapAmounts(s);
    applyHpBudgetV14(s); applyLaptopBudgetV16(s);
    sanitizeTransport(s); syncTransportRow(s);
    sanitizeSalary(s); syncSalaryRows(s);
    sanitizeMealPlan(s); syncMealRow(s);
    sanitizeExtraIncome(s); syncExtraRow(s);
    if (!Array.isArray(s.targets) || !s.targets.length) s.targets = d.targets;
    if ("bahan" in s) delete s.bahan;
    /* Persist hasil migrasi/default agar flag sekali jalan tercatat
       dan migrasi tidak terulang di muatan berikutnya. */
    try { localStorage.setItem(LS_KEY, JSON.stringify(s)); } catch (e2) {}
    return s;
  } catch (e) { return defaultState(); }
}
function save() {
  /* Cache offline di perangkat ini + sinkron debounce ke database D1.
     Penyimpanan utama adalah database D1, bukan localStorage. */
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {}
  if (typeof scheduleSync === "function") scheduleSync();
}
function ensureToday() {
  if (!state.day || state.day.date !== todayStr()) {
    state.day = { date: todayStr(), waterMl: 0, foodLog: [], missions: {}, skin: {} };
    save();
  }
}
ensureToday();

/* ---------- Hitungan turunan ---------- */
function sumRows(rows) { return rows.reduce(function (a, r) { return a + (Number(r.amount) || 0); }, 0); }
function surplus() { return sumRows(state.income) - sumRows(state.expense); }
function saldoNow() {
  return (Number(state.saldoAwal) || 0) +
    state.transactions.reduce(function (a, t) { return a + (Number(t.amount) || 0); }, 0);
}
function etaNow() { return computeETA(saldoNow(), surplus(), state.targets, new Date()); }
function dayTotals() {
  return state.day.foodLog.reduce(function (a, f) {
    a.kcal += Number(f.kcal) || 0; a.protein += Number(f.protein) || 0; return a;
  }, { kcal: 0, protein: 0 });
}
;
"use strict";
/* ---------- Toast ---------- */
function toast(title, body, icon) {
  var box = $("#toasts"), el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = '<div class="ic">' + (icon || "🔔") + '</div><div><b>' + esc(title) +
    "</b><span class='small muted'>" + esc(body || "") + '</span></div>' +
    '<button class="x" aria-label="Tutup">✕</button>';
  el.querySelector(".x").onclick = function () { el.remove(); };
  box.appendChild(el);
  setTimeout(function () { if (el.parentNode) el.remove(); }, 9000);
}

/* ---------- Navigasi ---------- */
function go(view) {
  if (view !== "diet") closeLiveCamera(); /* pindah tab = kamera mati */
  $$(".view").forEach(function (v) { v.classList.toggle("active", v.id === "view-" + view); });
  $$("[data-nav]").forEach(function (b) {
    if (b.classList.contains("nav") || b.parentNode.classList.contains("dock"))
      b.classList.toggle("on", b.getAttribute("data-nav") === view);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (view === "gym") drawWeightChart();
}
document.addEventListener("click", function (e) {
  var nav = e.target.closest("[data-nav]");
  if (nav) { go(nav.getAttribute("data-nav")); return; }
  var w = e.target.closest("[data-add-water]");
  if (w) {
    ensureToday();
    state.day.waterMl = Math.min(6000, state.day.waterMl + Number(w.getAttribute("data-add-water")));
    save(); renderDashboard();
    toast("Air tercatat 💧", "Total hari ini " + (state.day.waterMl / 1000).toFixed(2).replace(".", ",") + " L dari 3 L.", "💧");
  }
});

/* ---------- Komponen ETA ---------- */
function etaCardHTML(e) {
  return '<div class="rowline" style="align-items:flex-start"><div class="grow">' +
    '<div class="name">' + e.icon + " " + esc(e.label) + "</div>" +
    '<div class="bar"><i style="width:' + e.pct.toFixed(1) + '%"></i></div>' +
    '<div class="meta">Terkumpul ' + rp(e.allocated) + " / " + rp(e.amount) +
    " (" + e.pct.toFixed(0) + "%)" +
    (e.needCumulative > 0 ? " · kurang " + rp(e.needCumulative) : "") + "</div></div>" +
    '<div style="text-align:right"><span class="pill ' + (e.needCumulative <= 0 ? "green" : "") + '">' +
    esc(e.etaLabel) + "</span></div></div>";
}

/* ---------- Dashboard ---------- */
function renderDashboard() {
  ensureToday();
  var eta = etaNow(), tot = dayTotals();
  $("#dashSaldo").textContent = rp(saldoNow());
  $("#dashSurplus").textContent = rp(surplus()) + "/bln";
  var next = eta.filter(function (e) { return e.needCumulative > 0; })[0];
  var anyTarget = eta.some(function (e) { return e.amount > 0; });
  $("#dashNextTarget").textContent = next ? next.label : (anyTarget ? "Semua target tercapai 🎉" : "Menunggu data");
  $("#dashNextEta").textContent = next ? "ETA " + next.etaLabel : (anyTarget ? "🎉" : "Isi nominal di Keuangan");
  $("#dashKcal").textContent = Math.round(tot.kcal);
  $("#dashProtein").textContent = Math.round(tot.protein);
  $("#dashWater").textContent = (state.day.waterMl / 1000).toFixed(state.day.waterMl % 1000 ? 2 : 0).replace(".", ",");
  $("#barKcal").style.width = Math.min(100, tot.kcal / 1750 * 100) + "%";
  $("#barProtein").style.width = Math.min(100, tot.protein / 115 * 100) + "%";
  $("#barWater").style.width = Math.min(100, state.day.waterMl / 3000 * 100) + "%";
  var wl = state.weightLog.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  $("#dashWeight").textContent = wl.length ? String(wl[wl.length - 1].kg).replace(".", ",") + " kg" : "0 kg";
  $("#dashEta").innerHTML = eta.map(etaCardHTML).join("");
  var etaHint = $("#dashEtaHint");
  if (etaHint) etaHint.textContent = "Saldo + surplus dialokasikan berurutan: " +
    state.targets.map(function (t) { return t.label; }).join(" → ") +
    ". Nama & nominal target bisa diedit di tab Keuangan — ETA ikut berubah real-time.";
  var done = 0;
  $("#missionList").innerHTML = state.missions.map(function (m, i) {
    var on = !!state.day.missions[i]; if (on) done++;
    return '<label class="check ' + (on ? "done" : "") + '"><input type="checkbox" data-mission="' + i + '"' +
      (on ? " checked" : "") + '><span class="grow name">' + esc(m) + "</span></label>";
  }).join("");
  $("#missionCount").textContent = done + "/" + state.missions.length;
  $$("[data-mission]").forEach(function (cb) {
    cb.onchange = function () {
      state.day.missions[cb.getAttribute("data-mission")] = cb.checked;
      save(); renderDashboard();
    };
  });
  $("#dashNotifStatus").textContent = notifStatusText();
}

/* ---------- Roadmap Des 2026 – Jul 2027 (v11: nominal editable) ----------
   Satu sumber per konsep: teks roadmap memakai token {konsep} dan
   nilainya dibaca dari ROADMAP_PLAN (plan awal) ditimpa override
   state.roadmapAmounts hasil edit pengguna — nominal sama di banyak
   bulan/checklist/milestone selalu berubah bersamaan.
   PENTING: membuka/menampilkan roadmap TIDAK menyentuh data keuangan
   (tetap 0). Sinkronisasi dengan Keuangan/target hanya terjadi saat
   pengguna BENAR-BENAR mengedit (event edit di salah satu sisi):
   - edit di Roadmap -> baris Keuangan/target terkait ikut berubah;
   - edit di Keuangan/target -> override roadmap ikut berubah.
   Render tidak pernah menyalin nilai Keuangan (yang bisa 0) ke roadmap.
   Dana awal & saldo mulai adalah turunan yang tetap bisa diedit:
   mengeditnya menyesuaikan prorate XL sebagai penyeimbang agar
   danaAwal = prorate + sisa iServis dan
   saldoMulai = danaAwal - SIM C - timbangan selalu klop.
   Surplus murni turunan (gaji [+Maxim] - pengeluaran plan [-gym]),
   Pengeluaran plan dasar kini turunan komponen v27: kost aktual
   Rp600.000 + makan tier terpilih (default seimbang Rp800.000) +
   kuota estimasi Rp100.000 + skincare estimasi Rp150.000 +
   laundry/darurat estimasi Rp50.000 = pengeluaranLain
   Rp1.700.000 + transport aktif (bensin Rp300.000 default, atau
   Trans Jogja tarif x hari). Gym Rp150.000 estimasi mulai Mar.
   Pemasukan rencana acuan kontrak (v19): Insentif Kegiatan
   Rp2.550.000 + Insentif Penjualan target ±Rp603.097 (bisa
   dimatikan) = Rp3.115.519, menggantikan asumsi lama Rp3.175.387.
   Jadi surplus Jan default Rp3.115.519 - Rp2.000.000 = Rp1.115.519
   di mode bensin (tanpa insentif penjualan Rp550.519), dan naik
   Rp159.600 di mode Trans Jogja default.
   Anggaran skincare tahap 1/2 sebelumnya tidak punya nominal plan,
   jadi mulai Rp0 untuk diisi pengguna (tidak dikarang).
   Reset nominal = hapus override (roadmap kembali plan awal) TANPA
   mengubah data Keuangan; edit berikutnya di sisi mana pun
   menyinkronkan lagi. Semua tersimpan di state/D1, tanpa login. */
var ROADMAP_PLAN = {
  prorateXL: 0, sisaIServis: 0, saldoAwalKrisis: 60000, tunggakanKost: 500000,
  simC: 250000, timbanganSF400: 35000,
  kost: 600000, kuota: 100000, skincareRutin: 150000, laundryDarurat: 50000,
  targetHP: 3000000,
  maxim: 500000, topupMaxim: 50000, gym: 150000,
  skincare1: 0, skincare2: 0, targetMotor: 8000000, targetApartemen: 3800000
};
var ROADMAP_AMOUNT_LABELS = {
  danaAwal: "Dana awal lama (tidak berlaku)", prorateXL: "Prorata XL Des (tidak cair Jan)",
  sisaIServis: "Sisa iServis (tidak cair)", saldoAwalKrisis: "Uang tersisa 2 Jan 2027 (editable)",
  tunggakanKost: "Tunggakan kost dibayar Feb (editable)",
  simC: "SIM C", timbanganSF400: "Timbangan SF-400", saldoMulai: "Saldo mulai rencana (= uang tersisa)",
  gajiXL: "Total pemasukan XL rencana (turunan)",
  insentifKegiatan: "Insentif Kegiatan XL per bulan",
  insentifPenjualan: "Insentif Penjualan XL mulai Feb bila target (20% UMK 2027, belum pasti)",
  insentifPenjualanJanuari: "Insentif Penjualan XL Januari bila target (asumsi lama, cair 15 Feb)",
  kost: "Kost per bulan (aktual)", makan: "Makan / belanja bahan per bulan (tier terpilih)",
  kuota: "Kuota per bulan (estimasi, belum tahu)", skincareRutin: "Skincare rutin per bulan (estimasi, belum tahu)",
  laundryDarurat: "Laundry / darurat per bulan (estimasi, belum tahu)",
  pengeluaranLain: "Pengeluaran plan lain di luar transport (turunan komponen)",
  pengeluaranPlan: "Pengeluaran plan dasar (turunan)",
  bensin: "Bensin per bulan", tjTarif: "Tarif Trans Jogja pulang-pergi per hari",
  tjHari: "Hari kerja per bulan (Trans Jogja)",
  tjBulanan: "Trans Jogja per bulan (turunan)",
  hematTJ: "Selisih hemat Trans Jogja vs bensin (turunan)",
  transportAktif: "Transport aktif per bulan (turunan)",
  surplusJan: "Surplus Jan 2027 (turunan)", surplusFeb: "Surplus Feb 2027 (turunan)",
  surplusMar: "Surplus Mar 2027 (turunan)", targetHP: "Target HP",
  maxim: "Maxim per bulan", topupMaxim: "Top-up awal Maxim", gym: "Gym per bulan",
  skincare1: "Anggaran skincare tahap 1", skincare2: "Anggaran skincare tahap 2",
  targetMotor: "Target motor second manual kopling",
  targetApartemen: "Tabungan apartemen 1 bulan (estimasi sewa + deposit)"
};
function roadmapAmount(key) {
  var sal = sanitizeSalary(state);
  if (key === "insentifKegiatan") return sal.kegiatan;
  if (key === "insentifPenjualan") return sal.penjualanAktif ? sal.penjualan : 0;
  if (key === "insentifPenjualanJanuari") return sal.penjualanAktif ? sal.penjualanJanuari : 0;
  if (key === "gajiXL") return salaryTotal(sal);
  var t = sanitizeTransport(state);
  if (key === "bensin") return t.bensin;
  if (key === "tjTarif") return t.tjTarif;
  if (key === "tjHari") return t.tjHari;
  if (key === "tjBulanan") return tjMonthlyCost(t);
  if (key === "hematTJ") return t.bensin - tjMonthlyCost(t);
  if (key === "transportAktif") return transportActiveCost(t);
  if (key === "makan") return mealAmount(state);
  if (key === "pengeluaranLain") return roadmapAmount("kost") + roadmapAmount("makan") +
    roadmapAmount("kuota") + roadmapAmount("skincareRutin") + roadmapAmount("laundryDarurat");
  if (key === "pengeluaranPlan") return roadmapAmount("pengeluaranLain") + transportActiveCost(t);
  if (key === "danaAwal") return roadmapAmount("prorateXL") + roadmapAmount("sisaIServis");
  if (key === "saldoMulai") return roadmapAmount("saldoAwalKrisis");
  /* Krisis v32: Januari TANPA pemasukan XLS (tutup buku tgl 20,
     masuk 25 Des) -> defisit pengeluaran plan. Februari gaji
     pertama (5 Feb kegiatan + 15 Feb penjualan bila target)
     dikurangi tunggakan kost + SIM C + top-up Maxim; Maxim baru
     jalan Maret. Maret dst: gaji + Maxim - pengeluaran - gym. */
  if (key === "surplusJan") return extraMonthly(state) - roadmapAmount("pengeluaranPlan");
  if (key === "surplusFeb") return roadmapAmount("insentifKegiatan") + roadmapAmount("insentifPenjualanJanuari") + extraMonthly(state) -
    roadmapAmount("pengeluaranPlan") - roadmapAmount("tunggakanKost") -
    roadmapAmount("simC") - roadmapAmount("topupMaxim");
  if (key === "surplusMar") return roadmapAmount("gajiXL") + roadmapAmount("maxim") +
    extraMonthly(state) - roadmapAmount("pengeluaranPlan") - roadmapAmount("gym");
  var ov = (state.roadmapAmounts && typeof state.roadmapAmounts === "object") ? state.roadmapAmounts[key] : undefined;
  var v = (ov === undefined || ov === null) ? ROADMAP_PLAN[key] : Number(ov);
  return isFinite(v) && v >= 0 ? Math.round(v) : 0;
}
function roadmapIsDerived(key) {
  return key === "gajiXL" || key === "surplusJan" || key === "surplusFeb" || key === "surplusMar" ||
    key === "pengeluaranPlan" || key === "pengeluaranLain" || key === "tjBulanan" || key === "hematTJ" ||
    key === "transportAktif";
}
function fmtRoadmapValue(key, value) {
  return key === "tjHari" ? value + " hari" : rp(value);
}
/* Token nominal di teks roadmap: {konsep}, {±konsep}, {±konsep/bln}.
   Surplus tampil sebagai turunan (bukan tombol); nominal lain tombol
   inline yang bisa diketuk untuk edit di tempat tampil. */
function roadmapTextHTML(text) {
  return String(text).split(/(\{[^}]+\})/g).map(function (part) {
    var m = part.match(/^\{(±)?([A-Za-z0-9]+)(\/bln)?\}$/);
    if (!m) return esc(part);
    var prefix = m[1] || "", key = m[2], suffix = m[3] || "";
    var label = ROADMAP_AMOUNT_LABELS[key] || key;
    var shown = prefix + fmtRoadmapValue(key, roadmapAmount(key)) + suffix;
    if (roadmapIsDerived(key)) {
      return '<span class="rm-derived" data-rm-derived="' + key + '" title="' + esc(label) +
        ' — hasil hitung, tidak diedit langsung">' + esc(shown) + "</span>";
    }
    return '<button type="button" class="rm-amount" data-rm-amount="' + key +
      '" data-rm-prefix="' + esc(prefix) + '" data-rm-suffix="' + esc(suffix) +
      '" aria-label="Edit nominal ' + esc(label) + ", saat ini " + esc(fmtRoadmapValue(key, roadmapAmount(key))) +
      '. Ketuk untuk mengubah">' + esc(shown) + ' <span aria-hidden="true">✎</span></button>';
  }).join("");
}
/* Konsep yang sama di Keuangan/target (sinkron dua arah saat edit). */
function roadmapFinanceConcept(kind, label) {
  var l = String(label || "").toLowerCase();
  if (kind === "income" && l.indexOf("insentif") >= 0 && l.indexOf("kegiatan") >= 0) return "insentifKegiatan";
  if (kind === "income" && l.indexOf("insentif") >= 0 && l.indexOf("penjualan") >= 0) return "insentifPenjualan";
  if (kind === "income" && l.indexOf("maxim") >= 0) return "maxim";
  if (kind === "expense" && l.indexOf("kost") >= 0) return "kost";
  if (kind === "expense" && (l.indexOf("makan") >= 0 || l.indexOf("belanja bahan") >= 0)) return "makan";
  if (kind === "expense" && l.indexOf("kuota") >= 0) return "kuota";
  if (kind === "expense" && l.indexOf("skincare") >= 0) return "skincareRutin";
  if (kind === "expense" && (l.indexOf("laundry") >= 0 || l.indexOf("darurat") >= 0)) return "laundryDarurat";
  if (kind === "expense" && l.indexOf("gym") >= 0) return "gym";
  if (kind === "expense" && l.indexOf("bensin") >= 0) return "bensin";
  return null;
}
function roadmapTargetConcept(id) {
  return id === "hp" ? "targetHP" : id === "motor" ? "targetMotor" : id === "apartemen" ? "targetApartemen" : null;
}
function syncRoadmapFromFinance(key, value) {
  if (key === "insentifKegiatan" || key === "insentifPenjualan" || key === "insentifPenjualanJanuari") {
    var sal = sanitizeSalary(state);
    if (key === "insentifKegiatan") sal.kegiatan = Math.max(0, Math.round(Number(value) || 0));
    else if (key === "insentifPenjualanJanuari") { sal.penjualanJanuari = Math.max(0, Math.round(Number(value) || 0)); if (sal.penjualanJanuari > 0) sal.penjualanAktif = true; }
    else { sal.penjualan = Math.max(0, Math.round(Number(value) || 0)); if (sal.penjualan > 0) sal.penjualanAktif = true; }
    syncSalaryRows(state);
    return;
  }
  if (key === "makan") {
    var mp = sanitizeMealPlan(state); mp.amounts[mp.tier] = Math.max(0, Math.round(Number(value) || 0));
    syncMealRow(state); return;
  }
  if (key === "bensin") {
    sanitizeTransport(state).bensin = Math.max(0, Math.round(Number(value) || 0));
    syncTransportRow(state);
    return;
  }
  if (!key || !(key in ROADMAP_PLAN)) return;
  if (!state.roadmapAmounts || typeof state.roadmapAmounts !== "object") state.roadmapAmounts = {};
  state.roadmapAmounts[key] = Math.max(0, Math.round(Number(value) || 0));
}
function syncFinanceFromRoadmap(key, value) {
  if (key === "insentifKegiatan" || key === "insentifPenjualan" || key === "insentifPenjualanJanuari") {
    syncSalaryRows(state);
    return "Baris komponen di Keuangan ikut berubah — total pemasukan rencana " +
      rp(salaryTotal()) + "/bln, surplus & ETA terhitung ulang.";
  }
  if (key === "bensin" || key === "tjTarif" || key === "tjHari") {
    var rowT = syncTransportRow(state);
    return "Baris " + (rowT ? rowT.label : "transport") + " di Keuangan ikut jadi " +
      rp(transportActiveCost()) + "/bln — surplus & ETA terhitung ulang.";
  }
  if (key === "makan") { syncMealRow(state); return "Baris Makan di Keuangan ikut jadi " + rp(value) + " (tier terpilih)."; }
  var rows = { maxim: ["income", "Maxim"], gym: ["expense", "Gym (estimasi, mulai Mar)"],
    kost: ["expense", "Kost"], kuota: ["expense", "Kuota (estimasi, belum tahu)"],
    skincareRutin: ["expense", "Skincare (estimasi, belum tahu)"],
    laundryDarurat: ["expense", "Laundry / darurat (estimasi, belum tahu)"] };
  if (rows[key]) {
    var kind = rows[key][0];
    var row = state[kind].filter(function (r) { return roadmapFinanceConcept(kind, r.label) === key; })[0];
    if (!row) { row = { id: uid(), label: rows[key][1], amount: 0 }; state[kind].push(row); }
    row.amount = value;
    return "Baris " + rows[key][1] + " di Keuangan ikut jadi " + rp(value) + ".";
  }
  var targetIds = { targetHP: "hp", targetMotor: "motor", targetApartemen: "apartemen" };
  if (targetIds[key]) {
    var t = state.targets.filter(function (x) { return x.id === targetIds[key]; })[0];
    if (t) { t.amount = value; return "Target \"" + t.label + "\" di Keuangan ikut jadi " + rp(value) + " — ETA terhitung ulang."; }
    return "Target terkait sudah tidak ada di Keuangan, jadi hanya roadmap yang berubah.";
  }
  return "";
}
/* Terapkan edit nominal roadmap. Mengembalikan {ok, note} — ok=false
   berarti batal simpan (nilai lama tetap). */
function applyRoadmapAmount(key, value) {
  value = Math.round(Number(value));
  if (!isFinite(value) || value < 0) return { ok: false, note: "Nominal tidak valid — tidak disimpan." };
  if (!state.roadmapAmounts || typeof state.roadmapAmounts !== "object") state.roadmapAmounts = {};
  if (key === "saldoMulai") {
    state.roadmapAmounts.saldoAwalKrisis = value;
    return { ok: true, note: "Saldo mulai rencana = uang tersisa yang kamu edit; saldo aktual tetap manual di Keuangan." };
  }
  if (key === "insentifKegiatan" || key === "insentifPenjualan") {
    var salEdit = sanitizeSalary(state);
    if (key === "insentifKegiatan") salEdit.kegiatan = value;
    else { salEdit.penjualan = value; if (value > 0) salEdit.penjualanAktif = true; }
    return { ok: true, note: syncFinanceFromRoadmap(key, value) };
  }
  if (key === "bensin" || key === "tjTarif" || key === "tjHari") {
    if (key === "tjHari" && value > 31)
      return { ok: false, note: "Hari kerja maksimal 31 hari/bulan — tidak disimpan." };
    sanitizeTransport(state)[key] = value;
    return { ok: true, note: syncFinanceFromRoadmap(key, value) };
  }
  if (key === "makan") {
    var mpEdit = sanitizeMealPlan(state); mpEdit.amounts[mpEdit.tier] = value;
    return { ok: true, note: syncFinanceFromRoadmap(key, value) };
  }
  if (!(key in ROADMAP_PLAN)) return { ok: false, note: "Nominal tidak dikenal — tidak disimpan." };
  state.roadmapAmounts[key] = value;
  return { ok: true, note: syncFinanceFromRoadmap(key, value) };
}
function parseRoadmapInput(raw) {
  var t = String(raw == null ? "" : raw).trim().replace(/^rp\s*/i, "").replace(/[\s.]/g, "");
  if (!/^\d+$/.test(t)) return null;
  var v = Number(t);
  return isFinite(v) && v >= 0 && v <= 999999999999 ? v : null;
}
/* Editor inline di tempat nominal tampil: tap -> input angka mobile
   (inputmode numeric, format titik ribuan) + Simpan/Batal. Kosong/
   invalid = batal simpan, nilai lama tampil lagi. */
function openRoadmapEditor(btn) {
  var existing = document.querySelector(".rm-editor");
  if (existing) {
    var key0 = btn.getAttribute("data-rm-amount");
    var same = $$("[data-rm-amount]").filter(function (b) { return b.getAttribute("data-rm-amount") === key0; });
    var idx = same.indexOf(btn);
    renderRoadmap(); /* batalkan editor sebelumnya, lalu buka yang baru diketuk */
    var fresh = $$("[data-rm-amount]").filter(function (b) { return b.getAttribute("data-rm-amount") === key0; })[idx];
    if (!fresh) return;
    btn = fresh;
  }
  var key = btn.getAttribute("data-rm-amount");
  var label = ROADMAP_AMOUNT_LABELS[key] || key;
  var wrap = document.createElement("span");
  wrap.className = "rm-editor";
  wrap.setAttribute("data-rm-editor", key);
  wrap.innerHTML = '<span class="rm-editor-label">' + esc(label) + '</span>' +
    (key === "tjHari" ? "" : '<span class="rm-editor-rp">Rp</span>') +
    '<input type="text" inputmode="numeric" pattern="[0-9.]*" autocomplete="off" ' +
    'aria-label="Nominal baru ' + esc(label) + '" value="' +
    esc(roadmapAmount(key).toLocaleString("id-ID")) + '">' +
    (key === "tjHari" ? '<span class="rm-editor-rp">hari</span>' : "") +
    '<button type="button" class="btn small primary" data-rm-save>Simpan</button>' +
    '<button type="button" class="btn small" data-rm-cancel>Batal</button>';
  btn.parentNode.replaceChild(wrap, btn);
  var input = wrap.querySelector("input");
  /* Klik di editor (yang bisa berada di dalam label checklist) tidak
     boleh ikut mencentang checklist. */
  wrap.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); });
  input.addEventListener("input", function () {
    var digits = input.value.replace(/\D/g, "").slice(0, 12);
    input.value = digits ? Number(digits).toLocaleString("id-ID") : "";
  });
  function cancel() { renderRoadmap(); }
  function commit() {
    var value = parseRoadmapInput(input.value);
    if (value === null) {
      toast("Nominal kosong/tidak valid", "Edit " + label + " dibatalkan — nilai lama tetap " + fmtRoadmapValue(key, roadmapAmount(key)) + ".", "⚠️");
      renderRoadmap();
      return;
    }
    var res = applyRoadmapAmount(key, value);
    if (!res.ok) { toast("Tidak disimpan", res.note, "⚠️"); renderRoadmap(); return; }
    save(); /* cache offline + sinkron D1 */
    renderAll();
    toast(label + " jadi " + fmtRoadmapValue(key, roadmapAmount(key)) + " ✎",
      "Berlaku di semua tempat nominal ini tampil di Roadmap. " + res.note, "🗺️");
  }
  wrap.querySelector("[data-rm-save]").onclick = commit;
  wrap.querySelector("[data-rm-cancel]").onclick = cancel;
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); commit(); }
    else if (e.key === "Escape") { e.preventDefault(); cancel(); }
  });
  input.focus();
  if (input.select) input.select();
}
function bindRoadmapAmounts() {
  $$("[data-rm-amount]").forEach(function (btn) {
    btn.onclick = function (e) {
      e.preventDefault(); e.stopPropagation(); /* jangan centang checklist */
      openRoadmapEditor(btn);
    };
  });
  var reset = $("#roadmapResetAmounts");
  if (reset) reset.onclick = function () {
    var t = sanitizeTransport(state);
    var transportEdited = t.mode !== "bensin" || t.bensin !== 300000 || t.tjTarif !== 5400 || t.tjHari !== 26;
    var salR = sanitizeSalary(state);
    var salaryEdited = salR.kegiatan !== 2550000 || salR.penjualanJanuari !== 565519 || salR.penjualan !== 603097 || !salR.penjualanAktif;
    var mpR = sanitizeMealPlan(state);
    var mealEdited = mpR.tier !== "seimbang" || mpR.amounts.hemat !== 650000 || mpR.amounts.seimbang !== 800000 || mpR.amounts.nyaman !== 950000;
    var has = (state.roadmapAmounts && Object.keys(state.roadmapAmounts).length > 0) || transportEdited || salaryEdited || mealEdited;
    if (!has) { toast("Sudah plan awal", "Nominal Roadmap masih persis rencana awal — belum ada editan.", "🗺️"); return; }
    if (!confirm("Reset semua nominal Roadmap ke plan awal (termasuk transport mode Bensin Rp300.000 / Trans Jogja Rp5.400 x 26 hari dan pemasukan kontrak Insentif Kegiatan Rp2.550.000 + Insentif Penjualan Jan Rp565.519 / mulai Feb Rp603.097 aktif)? Baris transport & komponen pemasukan di Keuangan ikut kembali ke plan awal; saldo/transaksi/target lain TIDAK diubah.")) return;
    state.roadmapAmounts = {};
    state.transport = { mode: "bensin", bensin: 300000, tjTarif: 5400, tjHari: 26, rowId: t.rowId };
    syncTransportRow(state);
    state.salary = { kegiatan: 2550000, penjualanJanuari: 565519, penjualan: 603097, penjualanAktif: true,
      kegiatanRowId: salR.kegiatanRowId, penjualanRowId: salR.penjualanRowId };
    syncSalaryRows(state);
    state.mealPlan = { tier: "seimbang", amounts: { hemat: 650000, seimbang: 800000, nyaman: 950000 }, rowId: mpR.rowId };
    syncMealRow(state);
    ["kost", "kuota", "skincareRutin", "laundryDarurat"].forEach(function (k) { syncFinanceFromRoadmap(k, roadmapAmount(k)); });
    save(); renderAll();
    toast("Nominal Roadmap kembali ke plan awal ↺", "Kost Rp600.000, makan tier seimbang Rp800.000, transport Bensin Rp300.000/bln, pemasukan kontrak Rp2.550.000 + penjualan Jan Rp565.519 / Feb Rp603.097 aktif; saldo/transaksi/target lain tidak diubah.", "🗺️");
  };
}
var ROADMAP = [
  { id: "2026-12", months: ["2026-12"], month: "Des 2026", title: "Fondasi", icon: "🌱",
    finance: [
      "⚠️ Rencana dana awal lama TIDAK berlaku: uang iServis tidak cair dan pembukuan XLS tutup tgl 20 sedangkan masuk kerja 25 Des — prorata Des {prorateXL}, sisa iServis {sisaIServis}. Januari tanpa pemasukan XLS; gaji pertama 5 Feb (kegiatan) / 15 Feb (penjualan bila target)",
      "Uang tersisa {saldoAwalKrisis} (editable, kondisi 2 Jan) · tunggakan kost ±{tunggakanKost} dibayar Februari sekalian kost Januari (editable) · SIM C {simC} + Maxim geser setelah 5 Feb",
      "Saldo mulai rencana {±saldoMulai} = uang tersisa saja. Saldo aktual tetap kamu catat manual — aplikasi tidak mencatat transaksi palsu"
    ],
    diet: [
      "Mulai diet masak sendiri + timbang makanan (SF-400)",
      "Catat kalori/protein/air tiap hari, timbang badan tiap minggu"
    ],
    skin: [
      "Skincare tahap 1: Cetaphil 59 ml, Facetology (sunscreen), Azarine, micellar",
      "Anggaran skincare tahap 1: {skincare1} (belum ada nominal plan awal — ketuk untuk isi/edit)",
      "Pengingat skincare aktif: pagi 07.15 · re-apply 12.30 · malam 21.00"
    ],
    milestones: [
      { icon: "🌱", label: "Fondasi dimulai", big: false },
      { icon: "🪪", label: "SIM C Februari (setelah gaji pertama 5 Feb)", big: false }
    ],
    checklist: [
      "Siapkan dokumen SIM C (anggaran {simC}) — urus Februari setelah gaji pertama cair tgl 5 Feb",
      "Beli timbangan dapur SF-400 ({timbanganSF400})",
      "Beli skincare tahap 1: Cetaphil 59 ml, Facetology, Azarine, micellar (anggaran {skincare1})",
      "Mulai masak sendiri + timbang & catat makanan",
      "Aktifkan pengingat skincare (07.15 / 12.30 / 21.00, eksfoliasi Rab & Min)",
      "Catat berat badan awal (80+ kg) sebagai titik mulai",
      "Isi nominal rencana di tab Keuangan biar ETA hidup terhitung"
    ] },
  { id: "2027-01", months: ["2027-01"], month: "Jan 2027", title: "Bertahan: Januari Tanpa Gaji XLS", icon: "📱",
    finance: [
      "Pemasukan XL acuan kontrak mulai Februari {±gajiXL/bln} = Insentif Kegiatan {insentifKegiatan} (cair tgl 5 bln berikutnya) + Insentif Penjualan target {insentifPenjualan} (20% UMK 2027, cair tgl 15 bln berikutnya, hanya bila target tercapai; khusus kerja Januari {insentifPenjualanJanuari} cair 15 Feb — matikan di kartu Pemasukan di atas untuk skenario tanpa insentif penjualan). Mengedit komponen ikut mengubah barisnya di Keuangan",
      "Pengeluaran plan dasar {±pengeluaranPlan/bln} — kost aktual {kost} + makan tier terpilih {makan} (rombak dari Rp350rb yang terlalu ketat; atur tier di kartu Makan) + kuota {kuota} + skincare {skincareRutin} + laundry/darurat {laundryDarurat} (tiga terakhir estimasi, belum tahu) + transport aktif {transportAktif/bln} (sebelum gym {gym} mulai Mar)",
      "Transport: bensin {bensin/bln} vs Trans Jogja {tjTarif} PP/hari x {tjHari} = {tjBulanan/bln} — hemat {hematTJ/bln} kalau naik Trans Jogja (pilih mode & edit di kartu Transport di atas)",
      "⚠️ Januari TANPA pemasukan XLS (tutup buku tgl 20, masuk 25 Des; iServis tidak cair): surplus Jan {±surplusJan/bln} = defisit pengeluaran plan — mode bertahan, potong pengeluaran yang bisa ditunda, negosiasi kost dibayar Februari sekalian Januari",
      "Milestone kontrak 1/3: achieve target insentif Jan 2027 — modal peluang perpanjangan kontrak setelah 21 Mar 2027",
      "Gaji pertama XLS baru 5 Feb (kegiatan) / 15 Feb (penjualan bila target) → SIM C {simC} + daftar Maxim (top-up Taxsee {topupMaxim}, tetap Scoopy karbu 2011) geser ke Februari",
      "Setelah HP: target berikutnya Motor Second manual kopling {±targetMotor} khusus kerja/komuter — Maxim tetap Scoopy karbu 2011 (bulan tercapai mengikuti ETA hitungan, bukan tanggal kunci)"
    ],
    diet: [
      "Bodyweight di kost 3×/minggu (push-up, squat, plank, dll)",
      "Diet 1.750 kkal · protein 115 g · air 3 L tiap hari"
    ],
    skin: [
      "Konsisten tahap 1: cleanser + sunscreen pagi, re-apply 12.30, malam 21.00",
      "Eksfoliasi Rabu & Minggu malam saja"
    ],
    milestones: [
      { icon: "🧭", label: "Bertahan Januari tanpa gaji XLS", big: true },
      { icon: "🎯", label: "Achieve target insentif Jan (1/3)", big: false },
      { icon: "🪪", label: "SIM C Februari (anggaran {simC})", big: false },
      { icon: "🛵", label: "Daftar Maxim (top-up {topupMaxim})", big: false }
    ],
    checklist: [
      "Januari tanpa gaji XLS: atur makan/transport mode bertahan, negosiasi kost bayar Februari sekalian Januari",
      "Jaga target insentif Januari tercapai (penentu cair 15 Feb + peluang perpanjang)",
      "Bandingkan kandidat HP + pakai Checklist COD sebelum deal",
      "Bodyweight kost 3×/minggu jalan terus",
      "Diet 1.750 kkal / protein 115 g / air 3 L konsisten",
      "Skincare tahap 1 tidak bolong, terutama sunscreen",
      "Achieve target insentif bulan ini (1 dari 3 bulan penentu peluang perpanjang)",
      "SIM C digeser Februari setelah gaji pertama 5 Feb (anggaran {simC})",
      "Maxim digeser Februari setelah SIM C (top-up {topupMaxim}, tetap Scoopy karbu 2011)"
    ] },
  { id: "2027-02", months: ["2027-02"], month: "Feb 2027", title: "Gaji Pertama + SIM/Maxim + Nabung", icon: "🏍️",
    finance: [
      "Gaji pertama XLS: 5 Feb Insentif Kegiatan {insentifKegiatan} + 15 Feb Insentif Penjualan Januari {insentifPenjualanJanuari} bila target (asumsi lama); mulai kerja Februari insentif penjualan {insentifPenjualan} (20% UMK 2027, belum pasti sampai terbukti cair 15 Mar) — catat manual per komponen saat masuk",
      "Februari bayar tunggakan kost {tunggakanKost} sekalian Januari + SIM C {simC} + top-up Maxim {topupMaxim}; Maxim jalan Maret pakai Scoopy karbu 2011: tambahan {±maxim/bln}",
      "Surplus turunan Feb {±surplusFeb/bln} (= gaji pertama − pengeluaran plan − tunggakan − SIM − top-up) — bulan pemulihan, bukan bulan nabung besar",
      "Sunscreen makin wajib: kerja + ngojek = matahari terus",
      "Milestone kontrak 2/3: achieve target insentif Feb 2027 — jaga tren demi peluang perpanjangan"
    ],
    diet: [
      "Bodyweight kost 3×/minggu lanjut, naikkan repetisi bertahap",
      "Diet 1.750 kkal · protein 115 g · air 3 L lanjut"
    ],
    skin: [
      "Skincare tahap 2: Cetaphil 500 ml + Elformula (eksfoliasi)",
      "Anggaran skincare tahap 2: {skincare2} (belum ada nominal plan awal — ketuk untuk isi/edit)",
      "Re-apply sunscreen 12.30 jangan sampai lupa pas di jalan"
    ],
    milestones: [
      { icon: "💼", label: "Gaji pertama 5 & 15 Feb", big: true },
      { icon: "🛵", label: "SIM + daftar Maxim Feb, jalan Mar", big: false },
      { icon: "🧴", label: "Skincare tahap 2", big: false },
      { icon: "🎯", label: "Achieve target insentif Feb (2/3)", big: false }
    ],
    checklist: [
      "5 Feb gaji kegiatan + 15 Feb penjualan (bila target) — catat manual, bayar tunggakan kost sekalian Januari",
      "Bikin SIM C + daftar Maxim setelah 5 Feb; Maxim jalan Maret, catat tiap cair",
      "Beli Cetaphil 500 ml + Elformula (tahap 2, anggaran {skincare2})",
      "Nabung motor jalan — pantau ETA waterfall HP → motor",
      "Bodyweight 3×/minggu + diet konsisten",
      "Achieve target insentif bulan ini (2 dari 3 bulan penentu peluang perpanjang)"
    ] },
  { id: "2027-03", months: ["2027-03"], month: "Mar 2027", title: "Mulai Gym", icon: "🏋️",
    finance: [
      "Mulai gym {±gym/bln} (mengeditnya ikut mengubah pengeluaran Gym di Keuangan)",
      "Surplus turunan {±surplusMar/bln} (= pemasukan XL rencana + Maxim − pengeluaran plan dasar − gym), diarahkan ke motor second {±targetMotor}",
      "Milestone kontrak 3/3: achieve target insentif Mar 2027 — kontrak berakhir 21 Mar 2027, peluang perpanjangan ditentukan pencapaian target 3 bulan ini"
    ],
    diet: [
      "Gym 3×/minggu: upper / lower / full body",
      "Berat turun konsisten — catat tiap minggu, foto progress tiap bulan",
      "Protein 115 g dijaga biar otot tidak ikut turun"
    ],
    skin: [
      "Rutinitas tahap 2 konsisten; cuci muka setelah gym/keringatan",
      "Sunscreen pagi + re-apply 12.30 tetap wajib"
    ],
    milestones: [
      { icon: "🏋️", label: "Gym dimulai (3×/minggu)", big: false },
      { icon: "⚖️", label: "Berat turun konsisten", big: false },
      { icon: "🎯", label: "Achieve target insentif Mar (3/3) → peluang perpanjang", big: true }
    ],
    checklist: [
      "Daftar gym ({±gym/bln}), catat di pengeluaran Keuangan",
      "Jadwal gym 3×/minggu: upper / lower / full body",
      "Teknik gerakan dasar benar dulu, beban naik bertahap",
      "Timbang badan tiap minggu — tren turun konsisten",
      "Tabungan motor tetap jalan di tengah biaya gym",
      "Achieve target insentif bulan ini (3 dari 3) + tanyakan status perpanjangan kontrak sebelum 21 Mar 2027"
    ] },
  { id: "2027-04", months: ["2027-04"], month: "Apr 2027", title: "Nabung Motor + Ultah 20", icon: "🏍️",
    finance: [
      "Nabung Motor Second manual kopling {±targetMotor} — bulan tercapai mengikuti ETA waterfall (surplus skenario + Maxim), bukan tanggal kunci",
      "Pemasukan Apr 2027 bergantung perpanjangan kontrak — peluangnya dari pencapaian target insentif Jan–Mar 2027; sesuaikan komponen di kartu Pemasukan begitu status kontrak jelas",
      "Bandingkan kandidat motor manual kopling irit di tab Gadget & Motor + Checklist COD motor (surat/pajak/noka-nosin/kopling)",
      "Laptop UT + UKT UT ditunda dulu (katalog laptop tetap disimpan) — fokus HP → motor, lalu target ketiga tabungan apartemen 1 bulan {±targetApartemen} untuk Juni/Juli"
    ],
    diet: [
      "Gym 3×/minggu lanjut, beban progresif",
      "Target berat 66–72 kg (dari 80+ kg) 🎂 ultah ke-20 bulan ini"
    ],
    skin: [
      "Konsisten tahap 2 — kulit harusnya sudah jauh lebih bersih",
      "Foto progress wajah + badan buat bukti glow-up"
    ],
    milestones: [
      { icon: "🏍️", label: "Motor {±targetMotor} (ETA hitungan)", big: true },
      { icon: "⚖️", label: "Berat 66–72 kg (dari 80+)", big: true },
      { icon: "🎂", label: "26 Apr 2027 ultah ke-20 — ACHIEVE SEMUANYA: HP + motor (Juli cadangan bila meleset)", big: true }
    ],
    checklist: [
      "Pantau dana motor {±targetMotor} di ETA waterfall Keuangan",
      "Bandingkan kandidat motor + Checklist COD motor sebelum deal",
      "Berat menyentuh 66–72 kg — rayakan ultah ke-20 dengan bangga 🎂",
      "🎂 Checkpoint 26 Apr 2027: HP + motor achieve semuanya; bila meleset, tenggat cadangan Juli 2027",
      "Gym + diet + skincare tetap jalan, jangan kendor setelah milestone",
      "Laptop/UT ditunda — jangan ganggu dana motor"
    ] },
  { id: "2027-05-06", months: ["2027-05", "2027-06", "2027-07"], month: "Mei–Jul 2027", title: "Nabung Apartemen 1 Bulan · UT Ditunda", icon: "🏍️",
    finance: [
      "Motor Second manual kopling {±targetMotor}: tercapai mengikuti ETA hitungan surplus (dengan insentif penjualan + Maxim lebih cepat; tanpa insentif lebih lama) — cek ETA hidup di Keuangan, jangan kunci tanggal",
      "Mei: mulai nabung target ketiga Tabungan Apartemen 1 Bulan {±targetApartemen} (estimasi sewa studio Jogja Rp2,3–4,5jt/bln, umum Rp3–3,5jt termasuk IPL + deposit refundable ±Rp300rb — editable, cek listing saat dekat). Kebutuhan tabungan per bulan Mei–Jul dihitung di kartu target apartemen",
      "Juni/Juli: tabungan apartemen 1 bulan tercapai mengikuti surplus setelah HP+motor clear — bila April meleset, apartemen ikut geser",
      "Pemasukan Mei–Jul 2027 bergantung perpanjangan kontrak (peluang dari achieve target insentif 3 bulan pertama) — sesuaikan nominal komponen di kartu Pemasukan bila kontrak berubah",
      "Laptop UT + daftar/UKT UT ditunda dulu, bukan dihapus — katalog laptop tetap ada untuk rencana berikutnya"
    ],
    diet: [
      "Gym + diet lanjut menuju berat ideal 60–65 kg",
      "Jaga protein & tidur — kuliah + kerja + Maxim butuh tenaga"
    ],
    skin: [
      "Maintenance: rutinitas yang sudah jalan, jangan gonta-ganti produk",
      "Sunscreen tetap nomor satu"
    ],
    milestones: [
      { icon: "⭐", label: "Milestone pribadi: HP + motor tercapai (target Juli 2027)", big: true },
      { icon: "🏢", label: "Tabungan apartemen 1 bulan {±targetApartemen} (Juni/Juli)", big: true },
      { icon: "🏍️", label: "Motor second {±targetMotor} (ETA)", big: true },
      { icon: "🎓", label: "Laptop + UT ditunda", big: false },
      { icon: "⚖️", label: "Menuju berat ideal 60–65 kg", big: true }
    ],
    checklist: [
      "Dana motor {±targetMotor} terkumpul sesuai ETA — COD unit surat lengkap pajak hidup, cek noka/nosin & kopling",
      "Balik nama motor setelah deal (siapkan estimasi biayanya di luar harga unit)",
      "Laptop/UT ditunda: evaluasi lagi setelah motor beres",
      "Lanjut menuju berat ideal 60–65 kg",
      "⭐ Milestone pribadi tercapai: HP + motor sudah di tangan (target Juli 2027)",
      "Mei–Jul nabung apartemen 1 bulan {±targetApartemen} — survei unit studio Jogja, cek IPL/deposit/listrik sebelum deal"
    ] }
];
var roadmapOpen = {}; /* periode yang sedang expand (hanya tampilan, tidak disimpan) */
function roadmapIsNow(period, now) {
  now = now || new Date();
  var ym = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
  return period.months.indexOf(ym) >= 0;
}
function roadmapCounts() {
  var done = 0, total = 0, per = {};
  ROADMAP.forEach(function (p) {
    var d = 0;
    p.checklist.forEach(function (_, i) {
      total++;
      if (state.roadmap && state.roadmap[p.id + ":" + i]) { done++; d++; }
    });
    per[p.id] = { done: d, total: p.checklist.length };
  });
  return { done: done, total: total, per: per };
}
function roadmapListHTML(items) {
  return "<ul class='rm-list'>" + items.map(function (t) {
    return "<li>" + roadmapTextHTML(t) + "</li>";
  }).join("") + "</ul>";
}

/* ---------- Kartu Transport (Roadmap + Keuangan, state sama) ---------- */
function transportCardHTML() {
  var t = sanitizeTransport(state);
  var tj = tjMonthlyCost(t), hemat = t.bensin - tj, aktif = transportActiveCost(t);
  var hematText = hemat > 0
    ? "hemat <b class='pos'>" + rp(hemat) + "/bln</b> kalau pakai Trans Jogja"
    : hemat < 0
      ? "Trans Jogja <b class='neg'>lebih mahal " + rp(-hemat) + "/bln</b> dari bensin pada angka ini"
      : "biaya Trans Jogja dan bensin <b>sama persis</b> pada angka ini";
  function modeBtn(mode, label) {
    var on = t.mode === mode;
    return '<button type="button" class="' + (on ? "on" : "") + '" data-transport-mode="' + mode +
      '" aria-pressed="' + (on ? "true" : "false") + '">' + label + "</button>";
  }
  function numField(key, label, value, prefix, suffix) {
    return '<div class="field"><label class="flabel">' + label + '</label>' +
      '<div class="money-wrap">' + (prefix ? "<span>" + prefix + "</span>" : "") +
      '<input type="number" inputmode="numeric" min="0" step="' + (key === "tjHari" ? "1" : "100") +
      '" value="' + value + '" data-transport-input="' + key + '" aria-label="' + label + '"' +
      (suffix ? ' class="has-suffix"' : "") + ">" +
      (suffix ? '<span class="suffix">' + suffix + "</span>" : "") + "</div></div>";
  }
  return '<div class="card transport-card">' +
    "<h3>🛵 Transport: Bensin vs Trans Jogja</h3>" +
    '<p class="hint">Pilih mode aktif — biaya mode terpilih masuk baris pengeluaran di Keuangan, jadi <b>surplus &amp; ETA mengikuti mode ini</b>. Semua angka bisa diedit; hitungan di bawah bergerak sendiri.</p>' +
    '<div class="seg mb" role="group" aria-label="Mode transport aktif">' +
      modeBtn("bensin", "⛽ Bensin") + modeBtn("tj", "🚌 Trans Jogja") + "</div>" +
    '<div class="transport-grid">' +
      numField("bensin", "Bensin / bulan", t.bensin, "Rp", "") +
      numField("tjTarif", "Tarif Trans Jogja PP / hari", t.tjTarif, "Rp", "") +
      numField("tjHari", "Hari kerja / bulan", t.tjHari, "", "hari") +
    "</div>" +
    '<div class="note blue transport-calc">' +
      "🚌 Trans Jogja: <b>" + rp(t.tjTarif) + " × " + t.tjHari + " hari = " + rp(tj) + "/bln</b> · " +
      "⛽ Bensin: <b>" + rp(t.bensin) + "/bln</b><br>" +
      "Selisih: " + hematText + ".<br>" +
      "Mode aktif sekarang: <b>" + (t.mode === "tj" ? "🚌 Trans Jogja" : "⛽ Bensin") + " — " +
      rp(aktif) + "/bln</b> (surplus sekarang " + rp(surplus()) + "/bln)." +
    "</div>" +
    '<p class="hint mt" style="margin-bottom:0"><b>Catatan jujur:</b> Trans Jogja lebih hemat, tapi terikat jadwal &amp; rute bus — waktu tempuh bisa lebih lama dan tidak selalu pas dengan jam berangkat/pulangmu. Bensin lebih fleksibel (berangkat kapan saja, rute bebas), tapi biayanya lebih besar. Pilih yang paling masuk akal buat ritme kerjamu.</p>' +
    "</div>";
}
function renderTransportCards() {
  var html = transportCardHTML();
  ["#roadmapTransport", "#financeTransport"].forEach(function (sel) {
    var box = $(sel);
    if (box) box.innerHTML = html;
  });
  $$("[data-transport-mode]").forEach(function (btn) {
    btn.onclick = function () {
      var t = sanitizeTransport(state);
      var mode = btn.getAttribute("data-transport-mode");
      if (t.mode === mode) return;
      t.mode = mode;
      syncTransportRow(state);
      save(); renderAll();
      toast(mode === "tj" ? "Mode Trans Jogja aktif 🚌" : "Mode Bensin aktif ⛽",
        "Transport " + rp(transportActiveCost()) + "/bln masuk pengeluaran — surplus sekarang " +
        rp(surplus()) + "/bln, ETA terhitung ulang.", mode === "tj" ? "🚌" : "⛽");
    };
  });
  $$("[data-transport-input]").forEach(function (inp) {
    inp.onchange = function () {
      var key = inp.getAttribute("data-transport-input");
      var v = Math.round(num(inp.value));
      if (!isFinite(v) || v < 0 || (key === "tjHari" && v > 31)) {
        toast("Angka tidak valid", key === "tjHari"
          ? "Hari kerja harus 0–31 hari/bulan — nilai lama tetap dipakai."
          : "Nominal tidak boleh negatif — nilai lama tetap dipakai.", "⚠️");
        renderAll();
        return;
      }
      sanitizeTransport(state)[key] = v;
      syncTransportRow(state);
      save(); renderAll();
      var t = sanitizeTransport(state);
      toast("Transport diperbarui 🛵",
        "Bensin " + rp(t.bensin) + "/bln · Trans Jogja " + rp(t.tjTarif) + " × " + t.tjHari +
        " hari = " + rp(tjMonthlyCost(t)) + "/bln · mode aktif " + rp(transportActiveCost(t)) +
        "/bln, surplus " + rp(surplus()) + "/bln.", "🛵");
    };
  });
}

/* ---------- Kartu Pemasukan acuan kontrak (Roadmap + Keuangan) ---------- */
function salaryCardHTML() {
  var sal = sanitizeSalary(state);
  var total = salaryTotal(sal), tanpa = sal.kegiatan;
  function numField(key, label, value) {
    return '<div class="field"><label class="flabel">' + label + '</label>' +
      '<div class="money-wrap"><span>Rp</span>' +
      '<input type="number" inputmode="numeric" min="0" step="1000" value="' + value +
      '" data-salary-input="' + key + '" aria-label="' + label + '"></div></div>';
  }
  return '<div class="card transport-card">' +
    "<h3>💼 Pemasukan XL — acuan kontrak</h3>" +
    '<p class="hint">Kontrak kemitraan <b>22 Des 2026 – 21 Mar 2027</b>, Out Store Promotor Yogyakarta, <b>26 hari kerja</b>/bulan (sinkron dengan default hari Trans Jogja), libur 1 hari/minggu selain Sabtu/Minggu, 8 jam/hari fleksibel. Nominal di bawah = <b>rencana proyeksi</b> untuk surplus &amp; ETA — saldo aktual baru berubah saat kamu tap <b>Catat</b> per komponen pas uangnya cair. Insentif program/TURS ada tapi nominalnya tidak tetap, jadi <b>tidak dihitung</b> di rencana.</p>' +
    '<div class="seg mb" role="group" aria-label="Skenario insentif penjualan">' +
      '<button type="button" class="' + (sal.penjualanAktif ? "on" : "") + '" data-salary-skenario="dengan" aria-pressed="' + (sal.penjualanAktif ? "true" : "false") + '">🎯 Dengan insentif penjualan</button>' +
      '<button type="button" class="' + (!sal.penjualanAktif ? "on" : "") + '" data-salary-skenario="tanpa" aria-pressed="' + (!sal.penjualanAktif ? "true" : "false") + '">🛡️ Tanpa insentif penjualan</button>' +
    "</div>" +
    '<div class="transport-grid">' +
      numField("kegiatan", "Insentif Kegiatan / bulan (cair tgl 5)", sal.kegiatan) +
      numField("penjualanJanuari", "Insentif Penjualan Januari bila target (cair 15 Feb)", sal.penjualanJanuari) +
      numField("penjualan", "Insentif Penjualan mulai Februari bila target (cair tgl 15 bln berikutnya)", sal.penjualan) +
    "</div>" +
    '<div class="note blue transport-calc">' +
      "Insentif Kegiatan: <b>" + rp(sal.kegiatan) + "/bln</b> (prorata bila tidak full; ketidakhadiran selain sakit dokter dipotong 1/jumlah hari kegiatan) · " +
      "Insentif Penjualan Januari: <b>" + (sal.penjualanAktif ? rp(sal.penjualanJanuari) : "dimatikan (skenario aman)") + "</b> (asumsi lama, cair 15 Feb). Mulai kerja Februari: <b>" + (sal.penjualanAktif ? rp(sal.penjualan) + "/bln" : "dimatikan") + "</b> = 20% UMK Kota Jogja 2027 (Rp3.015.487), hanya bila target tercapai. <b>Belum pasti</b> sampai perusahaan memakai UMK 2027 — bukti insentif Februari cair 15 Maret.<br>" +
      "Total pemasukan rencana: <b>" + rp(total) + "/bln</b>" +
      (sal.penjualanAktif ? " · skenario tanpa insentif penjualan: <b>" + rp(tanpa) + "/bln</b>" : " · kalau target tercapai totalnya <b>" + rp(sal.kegiatan + sal.penjualan) + "/bln</b>") +
      " (surplus sekarang " + rp(surplus()) + "/bln, mengikuti skenario ini + mode transport)." +
    "</div>" +
    '<p class="hint mt" style="margin-bottom:0"><b>BPJS ditanggung perusahaan:</b> Ketenagakerjaan BPU Rp16.800 + Kesehatan Mandiri Kelas 2 Rp100.000 = <b>Rp116.800/bln</b> — info saja, bukan pemasukan/pengeluaranmu. <b>Catatan jujur:</b> insentif bisa berubah mengikuti kebijakan mitra, Kalau target insentif tercapai selama 3 bulan kontrak pertama (22 Des 2026–21 Mar 2027), ada <b>peluang perpanjangan kontrak</b> — jadi achieve target tiap bulan Jan–Mar 2027 adalah milestone-nya; Roadmap Apr–Jun 2027 bergantung perpanjangan itu.</p>' +
    "</div>";
}
function renderSalaryCards() {
  var html = salaryCardHTML();
  ["#roadmapSalary", "#financeSalary"].forEach(function (sel) {
    var box = $(sel);
    if (box) box.innerHTML = html;
  });
  $$("[data-salary-skenario]").forEach(function (btn) {
    btn.onclick = function () {
      var sal = sanitizeSalary(state);
      var aktif = btn.getAttribute("data-salary-skenario") === "dengan";
      if (sal.penjualanAktif === aktif) return;
      sal.penjualanAktif = aktif;
      syncSalaryRows(state);
      save(); renderAll();
      toast(aktif ? "Skenario dengan insentif penjualan 🎯" : "Skenario aman tanpa insentif penjualan 🛡️",
        "Total pemasukan rencana " + rp(salaryTotal()) + "/bln — surplus sekarang " +
        rp(surplus()) + "/bln, ETA terhitung ulang.", aktif ? "🎯" : "🛡️");
    };
  });
  $$("[data-salary-input]").forEach(function (inp) {
    inp.onchange = function () {
      var key = inp.getAttribute("data-salary-input");
      var v = Math.round(num(inp.value));
      if (!isFinite(v) || v < 0) {
        toast("Angka tidak valid", "Nominal tidak boleh negatif — nilai lama tetap dipakai.", "⚠️");
        renderAll();
        return;
      }
      var sal = sanitizeSalary(state);
      sal[key] = v;
      if ((key === "penjualan" || key === "penjualanJanuari") && v > 0) sal.penjualanAktif = true;
      syncSalaryRows(state);
      save(); renderAll();
      toast("Pemasukan rencana diperbarui 💼",
        "Kegiatan " + rp(sal.kegiatan) + " + Penjualan Jan " + rp(sal.penjualanJanuari) + " / Feb " +
        (sal.penjualanAktif ? rp(sal.penjualan) : "dimatikan") + " = " + rp(salaryTotal()) +
        "/bln, surplus " + rp(surplus()) + "/bln.", "💼");
    };
  });
}



/* ---------- Kartu rombak makan 3 tier (v27) ---------- */
var MEAL_TIERS = [
  { id: "hemat", name: "🥚 Hemat protein cukup", desc: "Telur+tempe jadi tulang punggung, ayam lebih sedikit. Protein ±105-125g, kalori diatur dari porsi nasi.",
    basket: "Beras 6kg ±Rp84rb · ayam fillet 3kg ±Rp180rb · telur 5kg ±Rp150rb · tempe 24 papan ±Rp84rb · tahu 4kg ±Rp40rb · sayur 5kg ±Rp50rb · pisang 2kg ±Rp30rb · bumbu/minyak/gas ±Rp32rb" },
  { id: "seimbang", name: "🍗 Seimbang enak (rekomendasi)", desc: "Ayam tiap hari, ada ikan buat variasi, tetap masak sendiri. Protein ±110-130g, 1.700-1.850 kkal dari porsi nasi 400-500g matang/hari.",
    basket: "Beras 6kg ±Rp84rb · ayam fillet 5kg ±Rp300rb · telur 4kg ±Rp120rb · tempe 20 papan ±Rp70rb · ikan kembung 2kg ±Rp70rb · sayur 6kg ±Rp60rb · pisang 3kg ±Rp45rb · tahu 2kg ±Rp20rb · bumbu/minyak/gas ±Rp31rb" },
  { id: "nyaman", name: "🥛 Nyaman", desc: "Ayam lebih banyak + susu, paling enak dan variatif, tapi menggerus surplus dan bisa melewatkan tenggat Juli.",
    basket: "Beras 6kg ±Rp84rb · ayam fillet 6kg ±Rp360rb · telur 4kg ±Rp120rb · tempe 16 papan ±Rp56rb · ikan 3kg ±Rp105rb · susu UHT 4L ±Rp72rb · sayur 6kg ±Rp60rb · pisang 4kg ±Rp60rb · bumbu/minyak/gas ±Rp33rb" }
];
function mealTierImpact(amount) {
  var delta = mealAmount(state) - amount; /* hemat per bulan vs tier aktif */
  var jan = roadmapAmount("surplusJan") + delta;
  var feb = roadmapAmount("surplusFeb") + delta;
  var mar = roadmapAmount("surplusMar") + delta;
  var need = roadmapAmount("targetHP") + roadmapAmount("targetMotor");
  var apr = roadmapAmount("saldoMulai") + jan + feb + mar * 2;
  var jul = apr + mar * 3;
  var when = apr >= need ? "April ✅" : jul >= need ? "Juli ✅" : "lewat Juli ⚠️";
  return { jan: jan, feb: feb, mar: mar, apr: apr, aprGap: need - apr, jul: jul, when: when };
}
function mealCardHTML() {
  var m = sanitizeMealPlan(state);
  return '<div class="card transport-card"><h3>🍚 Rombak Makan — 3 tier belanja bulanan</h3>' +
    '<p class="hint">Angka makan <b>Rp350.000/bln (±Rp11.600/hari)</b> terlalu ketat untuk target protein 105–130g/hari, jadi dirombak. Keranjang di bawah <b>estimasi harga Jogja</b> (beras ±Rp14rb/kg, ayam fillet ±Rp60rb/kg, telur ±Rp30rb/kg, tempe ±Rp3.500/papan — bukan harga presisi, cek pasar/Super Indo saat belanja). Pilih tier, nominalnya bisa diedit, baris Makan di Keuangan + surplus/ETA mengikuti tier terpilih. Kost aktual <b>' + rp(roadmapAmount("kost")) + '</b>, bensin <b>' + rp(roadmapAmount("bensin")) + '</b>; kuota/skincare/laundry masih <b>estimasi, belum tahu</b> dan editable di Roadmap/Keuangan.</p>' +
    MEAL_TIERS.map(function (t) {
      var amt = m.amounts[t.id], im = mealTierImpact(amt), on = m.tier === t.id;
      return '<div class="note ' + (on ? "blue" : "") + ' mt"><b>' + t.name + " — " + rp(amt) + '/bln</b>' + (on ? " · <b>terpilih</b>" : "") +
        "<br>" + t.desc + "<br><span class=\"muted\">" + t.basket + "</span>" +
        "<br>Arus Jan (tanpa gaji XLS) <b>" + rp(im.jan) + "</b> · Feb (gaji pertama−tunggakan−SIM) <b>" + rp(im.feb) + "</b> · Mar (+Maxim−gym) <b>" + rp(im.mar) + "</b>/bln" +
        " · proyeksi 26 Apr <b>" + rp(im.apr) + "</b> (" + (im.aprGap > 0 ? "kurang " + rp(im.aprGap) : "achieve ✅") + ")" +
        " · akhir Juli <b>" + rp(im.jul) + "</b> → HP+motor <b>" + im.when + "</b>" +
        '<div class="btnrow mt"><button type="button" class="btn small ' + (on ? "primary" : "") + '" data-meal-tier="' + t.id + '">' + (on ? "✓ Tier aktif" : "Pilih tier ini") + "</button>" +
        '<span class="money-wrap" style="max-width:190px"><span>Rp</span><input type="number" inputmode="numeric" min="0" step="10000" value="' + amt + '" data-meal-amount="' + t.id + '" aria-label="Nominal tier ' + t.id + '"></span></div></div>';
    }).join("") +
    '<p class="hint mt" style="margin-bottom:0"><b>Jujur:</b> sejak v32/v33 Januari tanpa gaji XLS dan gaji pertama baru Februari, proyeksi April/Juli turun jauh dari rencana lama — angka di atas sudah memasukkan defisit Januari, tunggakan kost, SIM, dan Maxim mulai Maret. Tier hemat membantu, tapi HP+motor April/Juli butuh pemasukan ekstra nyata; tidak dijanjikan.</p></div>';
}
function renderMealCards() {
  var html = mealCardHTML();
  ["#roadmapMeal", "#financeMeal", "#dietMeal"].forEach(function (sel) {
    var box = $(sel); if (box) box.innerHTML = html;
  });
  $$("[data-meal-tier]").forEach(function (btn) {
    btn.onclick = function () {
      var m = sanitizeMealPlan(state); m.tier = btn.getAttribute("data-meal-tier");
      syncMealRow(state); save(); renderAll();
      toast("Tier makan aktif 🍚", "Makan " + rp(mealAmount(state)) + "/bln — surplus sekarang " + rp(surplus()) + "/bln, ETA terhitung ulang.", "🍚");
    };
  });
  $$("[data-meal-amount]").forEach(function (inp) {
    inp.onchange = function () {
      var v = Math.round(num(inp.value));
      if (!isFinite(v) || v < 0) { toast("Angka tidak valid", "Nominal tier tidak boleh negatif.", "⚠️"); renderAll(); return; }
      var m = sanitizeMealPlan(state); m.amounts[inp.getAttribute("data-meal-amount")] = v;
      syncMealRow(state); save(); renderAll();
      toast("Nominal tier diperbarui 🍚", "Makan aktif " + rp(mealAmount(state)) + "/bln, surplus " + rp(surplus()) + "/bln.", "🍚");
    };
  });
}


function savingCardHTML() {
  sanitizeExtraIncome(state);
  var low = state.savingPlan.low, high = state.savingPlan.high;
  var jan = roadmapAmount("surplusJan"), feb = roadmapAmount("surplusFeb"), mar = roadmapAmount("surplusMar");
  function gap(v, t) { return v >= t ? '<span class="pos">✅ tercapai</span>' : '<span class="neg">kurang ' + rp(t - v) + "</span>"; }
  return '<div class="card transport-card"><h3>🎯 Target Saving Bulanan — jalan ke financial freedom</h3>' +
    '<p class="hint">Target saving <b>' + rp(low) + '–' + rp(high) + '/bln</b> (editable di bawah). Saving rencana = pemasukan (Insentif Kegiatan + Penjualan bila target + Maxim + pemasukan tambahan terpilih) − pengeluaran (kost ' + rp(roadmapAmount("kost")) + ', makan tier terpilih ' + rp(roadmapAmount("makan")) + ', transport aktif ' + rp(roadmapAmount("transportAktif")) + ', kuota/skincare/laundry estimasi, gym mulai Mar). Mengikuti skenario insentif + mode transport aktif.</p>' +
    '<ul class="tight">' +
    "<li>Jan (tanpa gaji XLS, defisit): <b>" + rp(jan) + "/bln</b> — ke " + rp(low) + " " + gap(jan, low) + ", ke " + rp(high) + " " + gap(jan, high) + "</li>" +
    "<li>Feb (gaji pertama - tunggakan/SIM/top-up): <b>" + rp(feb) + "/bln</b> — ke " + rp(low) + " " + gap(feb, low) + ", ke " + rp(high) + " " + gap(feb, high) + "</li>" +
    "<li>Mar dst (+Maxim −gym, saving menetap): <b>" + rp(mar) + "/bln</b> — ke " + rp(low) + " " + gap(mar, low) + ", ke " + rp(high) + " " + gap(mar, high) + "</li></ul>" +
    '<div class="transport-grid">' +
    '<div class="field"><label class="flabel">Target saving bawah / bulan</label><div class="money-wrap"><span>Rp</span><input type="number" inputmode="numeric" min="0" step="100000" value="' + low + '" data-saving-input="low"></div></div>' +
    '<div class="field"><label class="flabel">Target saving atas / bulan</label><div class="money-wrap"><span>Rp</span><input type="number" inputmode="numeric" min="0" step="100000" value="' + high + '" data-saving-input="high"></div></div></div>' +
    '<p class="hint mt" style="margin-bottom:0"><b>Jujur:</b> dengan gaji XLS saja saving ' + rp(low) + '–' + rp(high) + ' sangat berat — bahkan dengan insentif penjualan + Maxim standar saving menetap baru ±' + rp(mar) + '/bln. Tuasnya: Maxim kencang ke Rp1jt (+Rp500rb), mode Trans Jogja (+' + rp(Math.max(0, roadmapAmount("hematTJ"))) + '), tier makan hemat, insentif program/TURS bila cair (tidak dihitung), dan opsi pemasukan tambahan di kartu bawah. Milestone bertahap: Jan bertahan, Feb gaji pertama + SIM/Maxim, Mar Maxim jalan dan saving menetap mulai, target berikutnya mengikuti ETA nyata.</p></div>';
}
function extraIncomeCardHTML() {
  var e = sanitizeExtraIncome(state);
  return '<div class="card transport-card"><h3>💡 Opsi Pemasukan Tambahan Selain Maxim</h3>' +
    '<p class="hint">Profilmu: kerja promotor XL 08.00–17.00, 26 hari, Scoopy karbu 2011 STNK hidup, kontrak melarang jual produk kompetitor XL tanpa izin tertulis. Centang opsi + edit estimasi bersihnya — yang terpilih masuk hitungan saving, surplus, ETA, dan gap April. Semua angka <b>estimasi, bukan penghasilan pasti</b>.</p>' +
    EXTRA_OPTIONS.map(function (o) {
      var on = !!e.selected[o.id];
      return '<div class="note ' + (on ? "blue" : "") + ' mt"><b>' + o.name + "</b> — " + o.range + "<br>" + o.detail +
        (o.disabled ? "" : '<div class="btnrow mt"><button type="button" class="btn small ' + (on ? "primary" : "") + '" data-extra-toggle="' + o.id + '">' + (on ? "✓ Dipilih" : "Pilih opsi ini") + "</button>" +
        '<span class="money-wrap" style="max-width:190px"><span>Rp</span><input type="number" inputmode="numeric" min="0" step="50000" value="' + e.amounts[o.id] + '" data-extra-amount="' + o.id + '" aria-label="Estimasi bersih ' + o.id + '"></span><span class="muted">/bln estimasi</span></div>') +
        "</div>";
    }).join("") +
    '<p class="hint mt" style="margin-bottom:0">Total pemasukan tambahan terpilih: <b>' + rp(extraMonthly(state)) + '/bln</b>. Catat realisasinya manual di Keuangan — estimasi ini hanya untuk proyeksi saving/gap.</p></div>';
}
function renderSavingCards() {
  ["#roadmapSaving", "#financeSaving"].forEach(function (sel) { var b = $(sel); if (b) b.innerHTML = savingCardHTML(); });
  ["#roadmapExtra", "#financeExtra"].forEach(function (sel) { var b = $(sel); if (b) b.innerHTML = extraIncomeCardHTML(); });
  $$("[data-saving-input]").forEach(function (inp) {
    inp.onchange = function () {
      var v = Math.round(num(inp.value));
      if (!isFinite(v) || v < 0) { renderAll(); return; }
      sanitizeExtraIncome(state); state.savingPlan[inp.getAttribute("data-saving-input")] = v;
      save(); renderAll();
    };
  });
  $$("[data-extra-toggle]").forEach(function (btn) {
    btn.onclick = function () {
      var e = sanitizeExtraIncome(state), id = btn.getAttribute("data-extra-toggle");
      e.selected[id] = !e.selected[id]; syncExtraRow(state); save(); renderAll();
      toast("Opsi pemasukan diperbarui 💡", "Tambahan terpilih " + rp(extraMonthly(state)) + "/bln — saving & ETA terhitung ulang.", "💡");
    };
  });
  $$("[data-extra-amount]").forEach(function (inp) {
    inp.onchange = function () {
      var v = Math.round(num(inp.value));
      if (!isFinite(v) || v < 0) { renderAll(); return; }
      sanitizeExtraIncome(state).amounts[inp.getAttribute("data-extra-amount")] = v;
      syncExtraRow(state); save(); renderAll();
    };
  });
}

/* ---------- Kartu skenario motor impian vs realistis (v23) ---------- */

function aprilCheckpointHTML() {
  var need = roadmapAmount("targetHP") + roadmapAmount("targetMotor");
  var projected = roadmapAmount("saldoMulai") + roadmapAmount("surplusJan") + roadmapAmount("surplusFeb") +
    roadmapAmount("surplusMar") + roadmapAmount("surplusMar");
  var july = projected + roadmapAmount("surplusMar") * 3;
  var gap = need - projected;
  var tjGain = Math.max(0, roadmapAmount("hematTJ")) * 4;
  return '<div class="note blue mt"><b>🎂 Checkpoint 26 April 2027 (ultah ke-20) vs ⭐ Juli 2027 achieve semuanya.</b> ' +
    'Kebutuhan HP + motor <b>' + rp(need) + '</b>. Proyeksi terkumpul s.d. April (saldo mulai rencana ' + rp(roadmapAmount("saldoMulai")) +
    ' + arus Jan–Apr ' + rp(roadmapAmount("surplusJan") + roadmapAmount("surplusFeb") + roadmapAmount("surplusMar") * 2) +
    '; Januari defisit tanpa gaji XLS, Februari gaji pertama terpotong tunggakan/SIM/top-up, Maxim mulai Maret) = <b>' + rp(projected) + '</b>. Proyeksi akhir Juli <b>' + rp(july) + '</b>. ' +
    (gap > 0
      ? 'Jadi per 26 April masih <b>kurang ±' + rp(gap) + '</b> untuk dua-duanya' + (projected >= roadmapAmount("targetHP") ? ' — HP tercapai, dana motor ±' + Math.round((projected - roadmapAmount("targetHP")) / roadmapAmount("targetMotor") * 100) + '%' : ' — bahkan HP belum tercapai pada skenario dasar ini') + '. Akhir Juli pun ' + (july >= need ? 'achieve pada angka ini' : 'masih kurang ±' + rp(need - july)) + '. Opsi menutup gap: klien @nadasaurus.web, Maxim lebih kencang, Trans Jogja (hemat ±' + rp(tjGain) + ' Jan–Apr), tier hemat, motor lebih murah, insentif program bila cair. Tanpa pemasukan ekstra, April/Juli belum realistis — tidak dijanjikan.'
      : 'Proyeksi sudah menutup kebutuhan per April pada angka rencana ini — tetap bergantung insentif tercapai, Maxim, dan perpanjangan kontrak.') +
    '</div>';
}


function aprilAggressiveHTML() {
  var need = roadmapAmount("targetHP") + roadmapAmount("targetMotor");
  var start = roadmapAmount("saldoMulai");
  var perMonth = Math.max(0, (need - start) / 4);
  var baseAvg = (roadmapAmount("surplusJan") + roadmapAmount("surplusFeb") + roadmapAmount("surplusMar") * 2) / 4;
  var gap = perMonth - baseAvg;
  var tj = Math.max(0, roadmapAmount("hematTJ"));
  var maximExtraAvg = 500000 * 2 / 4; /* Maxim naik Rp500rb->Rp1jt Mar-Apr: rata-rata Jan-Apr */
  var combos = [
    { name: "Dasar saja (bensin + Maxim " + rp(roadmapAmount("maxim")) + "/bln)", add: 0 },
    { name: "+ Mode Trans Jogja", add: tj },
    { name: "+ Maxim naik ke Rp1.000.000/bln (Mar–Apr)", add: maximExtraAvg },
    { name: "+ Trans Jogja + Maxim Rp1jt/bln", add: tj + maximExtraAvg },
    { name: "+ TJ + Maxim Rp1jt + motor NVL Rp7,68jt (hemat Rp320rb)", add: tj + maximExtraAvg + 320000 / 4 },
    { name: "+ TJ + Maxim Rp1jt + Vixion Old ±Rp6jt (pajak mati = risiko biaya)", add: tj + maximExtraAvg + 2000000 / 4 },
    { name: "+ TJ + Maxim Rp1jt + hemat pengeluaran Rp350rb/bln", add: tj + maximExtraAvg + 350000 }
  ];
  return '<div class="note mt"><b>🔥 Skenario agresif 26 April 2027 — achieve HP + motor.</b> Kebutuhan <b>' + rp(need) +
    '</b>, uang tersisa <b>' + rp(start) + '</b> (Januari defisit, gaji pertama Februari, Maxim Maret; tunggakan/SIM/top-up sudah di arus Feb), jadi perlu nabung <b>±' + rp(Math.round(perMonth)) + '/bln</b> selama Jan–Apr. Surplus dasar rata-rata <b>' + rp(Math.round(baseAvg)) +
    '/bln</b> (Jan defisit tanpa gaji, Feb pemulihan, Mar–Apr +Maxim−gym) → <b>gap ±' + rp(Math.round(Math.max(0, gap))) + '/bln</b>. Tuas editable: mode TJ di kartu Transport, target Maxim & nominal lain di Roadmap/Keuangan, target HP/motor editable — tabel ini bergerak mengikuti editanmu. Insentif program/TURS tidak dihitung (tidak pasti) = bonus penutup gap bila cair.' +
    '<ul class="tight">' + combos.map(function (c) {
      var total = baseAvg + c.add, closes = total >= perMonth;
      return "<li>" + c.name + ": <b>" + rp(Math.round(total)) + "/bln</b> — " +
        (closes ? '<span class="pos">✅ menutup gap April</span>' : '<span class="neg">❌ masih kurang ±' + rp(Math.round(perMonth - total)) + "/bln</span>") + "</li>";
    }).join("") + "</ul>" +
    '<b>Jujur:</b> setelah gaji pertama geser ke Februari, April achieve semuanya praktis butuh pemasukan ekstra besar (mis. beberapa klien web) di luar tuas tabel ini. Juli pun mengikuti proyeksi di atas. Tidak ada janji palsu — fokus Februari: gaji pertama masuk, tunggakan beres, SIM/Maxim jalan.</div>';
}


function apartmentHTML() {
  var target = roadmapAmount("targetApartemen");
  var monthly = roadmapAmount("surplusMar"); /* surplus rencana Mar dst */
  var mayJun = monthly * 2, mayJul = monthly * 3;
  var when = mayJun >= target ? "Juni ✅" : mayJul >= target ? "Juli ✅" : "lewat Juli ⚠️ (kurang " + rp(target - mayJul) + ")";
  return '<div class="note blue mt"><b>🏢 Target ketiga: Tabungan Apartemen 1 Bulan (Juni/Juli) — ' + rp(target) + ' editable.</b> ' +
    'Estimasi sewa studio apartemen Jogja <b>Rp2,3–4,5jt/bln</b> (umum <b>Rp3–3,5jt termasuk IPL</b>, mis. Student Castle; Mataram City lebih mahal Rp4,5–5jt; dicek 29 Des 2026 via listing Travelio, harga berubah) + <b>deposit refundable ±Rp300rb</b> yang umumnya diminta sebelum check-in dan kembali setelah check-out bila unit baik. Default target = sewa ±Rp3,5jt + deposit Rp300rb. Listrik/air/parkir bisa di luar sewa — cek sebelum deal.<br>' +
    'Bila HP+motor sudah clear, surplus rencana <b>' + rp(monthly) + '/bln</b>: nabung Mei–Jun terkumpul <b>' + rp(mayJun) + '</b>, Mei–Jul <b>' + rp(mayJul) + '</b> → apartemen tercapai <b>' + when + '</b>. ' +
    'Kebutuhan tabungan: <b>' + rp(Math.round(target / 2)) + '/bln</b> bila mau Juni (Mei–Jun), atau <b>' + rp(Math.round(target / 3)) + '/bln</b> bila Juli (Mei–Jul). ' +
    'Setelah krisis gaji pertama Februari, apartemen Juni/Juli hanya realistis bila HP+motor clear lebih dulu lewat pemasukan ekstra + kontrak diperpanjang; bila belum, apartemen geser mengikuti ETA waterfall di Keuangan.</div>';
}
function dreamMotorCardHTML() {
  var target = roadmapAmount("targetMotor");
  var surplusPlan = roadmapAmount("surplusMar"); /* surplus rencana Mar (XL+Maxim-gym) */
  function delayText(diff) {
    if (diff <= 0) return "masuk target — tanpa mundur";
    if (!(surplusPlan > 0)) return "mundur mengikuti surplus rencana";
    var months = diff / surplusPlan;
    if (months < 0.6) return "mundur ±" + Math.max(1, Math.round(months * 4)) + " minggu";
    return "mundur ±" + (Math.round(months * 10) / 10).toString().replace(".", ",") + " bulan";
  }
  var rows = [
    { name: "🥇 Suzuki GSX-R150", price: "Rp12,00–16,00jt", ref: 12000000, tag: "Impian #1 — mengorbankan tenggat Juli 2027", cls: "neg" },
    { name: "🥈 Honda CBR150R K45G", price: "Rp13,00–15,50jt", ref: 13000000, tag: "Impian #2 — mengorbankan tenggat Juli 2027", cls: "neg" },
    { name: "🥉 Yamaha R15 V3", price: "terdekat Rp8,70jt", ref: 8700000, tag: "Stretch — hanya bila ada pemasukan ekstra", cls: "" },
    { name: "Yamaha R15 V2", price: "median ±Rp9,75jt", ref: 9750000, tag: "Stretch lebih berat", cls: "" },
    { name: "Yamaha Vixion NVA", price: "umumnya Rp9,20jt+", ref: 9200000, tag: "Stretch — fallback pilihanmu bila fairing tidak memungkinkan", cls: "" },
    { name: "✅ Yamaha Vixion NVL", price: "median ±Rp7,68jt", ref: 7680000, tag: "Paling realistis — masuk budget, ETA mengikuti proyeksi v33", cls: "pos" }
  ];
  return '<div class="card"><h3>⭐ Motor Impian vs Realistis — target Juli 2027</h3>' +
    '<p class="hint">Prioritasmu: <b>GSX-R150 &gt; CBR K45G &gt; R15 &gt; Vixion NVA &gt; Vixion NVL (fallback realistis)</b>. Harga FB Marketplace DIY dicek 28 Des 2026. Target motor saat ini <b>' + rp(target) + '</b> (editable di Keuangan/Roadmap — tidak dinaikkan diam-diam; naikkan sendiri ke Rp8,70jt/Rp9,20jt bila memilih stretch). Selisih dihitung dari target saat ini, mundur ETA dari surplus rencana Mar <b>' + rp(surplusPlan) + '/bln</b> (transparan, berubah mengikuti editanmu).</p>' +
    '<ul class="tight">' + rows.map(function (r) {
      var diff = r.ref - target;
      var diffText = diff > 0 ? "+" + rp(diff) + " dari target" : rp(-diff) + " di bawah target";
      return "<li><b>" + r.name + "</b> — " + r.price + " · " + diffText + " · " + delayText(diff) + ' · <span class="' + r.cls + '">' + r.tag + "</span></li>";
    }).join("") + "</ul>" +
    aprilCheckpointHTML() + aprilAggressiveHTML() + apartmentHTML() +
    '<p class="hint" style="margin-bottom:0"><b>Kesimpulan jujur v33:</b> setelah Januari tanpa gaji dan gaji pertama Februari, bahkan NVL pun ETA-nya mengikuti proyeksi baru di atas — bukan lagi aman Juli secara otomatis. R15/NVA/GSX/CBR hanya masuk akal bila pemasukan ekstra nyata menutup gap. Fokus terdekat: bertahan Januari, gaji pertama Februari, tunggakan beres, SIM/Maxim jalan Maret.</p></div>';
}
function renderDreamMotorCards() {
  ["#roadmapDreamMotor", "#gadgetDreamMotor"].forEach(function (sel) {
    var el = $(sel); if (el) el.innerHTML = dreamMotorCardHTML();
  });
}

function renderRoadmap() {
  renderDreamMotorCards();
  renderSalaryCards();
  renderTransportCards();
  renderMealCards();
  renderSavingCards();
  var box = $("#roadmapList");
  if (!box) return;
  if (!state.roadmap || typeof state.roadmap !== "object") state.roadmap = {};
  var counts = roadmapCounts();
  var nowPeriod = ROADMAP.filter(function (p) { return roadmapIsNow(p); })[0];
  /* Periode bulan ini terbuka secara default (pertama kali render). */
  if (nowPeriod && roadmapOpen[nowPeriod.id] === undefined) roadmapOpen[nowPeriod.id] = true;
  box.innerHTML = ROADMAP.map(function (p) {
    var isNow = roadmapIsNow(p);
    var c = counts.per[p.id];
    var open = !!roadmapOpen[p.id];
    var complete = c.total > 0 && c.done === c.total;
    return '<article class="roadmap-row' + (isNow ? " is-now" : "") + (complete ? " is-complete" : "") +
      '" data-roadmap-period="' + p.id + '">' +
      '<div class="rm-cell rm-month"><span class="rm-dot" aria-hidden="true">' + p.icon + "</span>" +
        '<div class="rm-month-name">' + esc(p.month) + "</div>" +
        '<div class="rm-title">' + esc(p.title) + "</div>" +
        (isNow ? '<span class="pill green rm-now">● Sekarang</span>' : "") +
        (complete ? '<span class="pill green">✅ Tuntas</span>' : "") +
        '<div class="rm-progress" data-rm-progress="' + p.id + '">Checklist ' + c.done + "/" + c.total + "</div>" +
        '<button type="button" class="btn small rm-toggle" data-rm-toggle="' + p.id +
          '" aria-expanded="' + (open ? "true" : "false") + '">' +
          (open ? "▾ Tutup checklist" : "▸ Detail checklist") + "</button></div>" +
      '<div class="rm-cell"><span class="rm-label">💰 Keuangan &amp; Target</span>' + roadmapListHTML(p.finance) + "</div>" +
      '<div class="rm-cell"><span class="rm-label">🥗 Diet &amp; Latihan</span>' + roadmapListHTML(p.diet) + "</div>" +
      '<div class="rm-cell"><span class="rm-label">🧴 Skincare</span>' + roadmapListHTML(p.skin) + "</div>" +
      '<div class="rm-cell"><span class="rm-label">🏆 Milestone</span><div class="rm-milestones">' +
        p.milestones.map(function (m) {
          return '<span class="rm-milestone' + (m.big ? " big" : "") + '">' + m.icon + " " + roadmapTextHTML(m.label) + "</span>";
        }).join("") + "</div></div>" +
      '<div class="rm-detail" data-rm-detail="' + p.id + '"' + (open ? "" : " hidden") + ">" +
        '<h3>✅ Checklist ' + esc(p.month) + " — " + esc(p.title) + "</h3>" +
        '<p class="hint">Centang yang sudah beres — tersimpan otomatis di database (D1), tanpa login. Mencentang tidak mengubah saldo/nominal keuanganmu.</p>' +
        p.checklist.map(function (item, i) {
          var key = p.id + ":" + i, on = !!state.roadmap[key];
          return '<label class="check ' + (on ? "done" : "") + '"><input type="checkbox" data-roadmap-check="' +
            key + '"' + (on ? " checked" : "") + '><span class="grow name">' + roadmapTextHTML(item) + "</span></label>";
        }).join("") +
      "</div></article>";
  }).join("");
  updateRoadmapProgress();
  $$("[data-rm-toggle]").forEach(function (btn) {
    btn.onclick = function () {
      var id = btn.getAttribute("data-rm-toggle");
      roadmapOpen[id] = !roadmapOpen[id];
      var detail = document.querySelector('[data-rm-detail="' + id + '"]');
      if (detail) detail.hidden = !roadmapOpen[id];
      btn.setAttribute("aria-expanded", roadmapOpen[id] ? "true" : "false");
      btn.textContent = roadmapOpen[id] ? "▾ Tutup checklist" : "▸ Detail checklist";
    };
  });
  $$("[data-roadmap-check]").forEach(function (cb) {
    cb.onchange = function () {
      var key = cb.getAttribute("data-roadmap-check");
      if (cb.checked) state.roadmap[key] = true;
      else delete state.roadmap[key];
      save(); /* cache offline + sinkron D1 (state yang sama, tanpa login) */
      var label = cb.closest(".check");
      if (label) label.classList.toggle("done", cb.checked);
      updateRoadmapProgress();
      var periodId = key.split(":")[0];
      var counts2 = roadmapCounts(), c2 = counts2.per[periodId];
      var prog = document.querySelector('[data-rm-progress="' + periodId + '"]');
      if (prog && c2) prog.textContent = "Checklist " + c2.done + "/" + c2.total;
      var row = document.querySelector('[data-roadmap-period="' + periodId + '"]');
      if (row && c2) row.classList.toggle("is-complete", c2.total > 0 && c2.done === c2.total);
    };
  });
  bindRoadmapAmounts();
}
function updateRoadmapProgress() {
  var counts = roadmapCounts();
  var text = $("#roadmapProgressText"), bar = $("#roadmapProgressBar");
  if (text) text.textContent = counts.done + "/" + counts.total;
  if (bar) bar.style.width = (counts.total ? counts.done / counts.total * 100 : 0) + "%";
}

/* ---------- Keuangan ---------- */
var qtType = 1;
function moneyRowHTML(kind, r) {
  var isIn = kind === "income";
  return '<div class="money-row"><div class="money-row-top"><div class="grow">' +
    '<input type="text" value="' + esc(r.label) + '" data-row-label="' + kind + ":" + r.id +
    '" aria-label="Nama ' + (isIn ? "pemasukan" : "pengeluaran") + '"></div>' +
    '<button class="delbtn" data-row-del="' + kind + ":" + r.id + '" aria-label="Hapus baris ' + esc(r.label) + '">🗑</button></div>' +
    '<div class="money-row-bottom"><div class="money-wrap"><span>Rp</span>' +
    '<input type="number" inputmode="numeric" min="0" step="1000" value="' + (Number(r.amount) || 0) +
    '" data-row-amount="' + kind + ":" + r.id + '" aria-label="Nominal ' + esc(r.label) + '"></div>' +
    '<button type="button" class="catat-btn ' + kind + '" data-row-catat="' + kind + ":" + r.id +
    '" aria-label="Catat ' + (isIn ? "pemasukan" : "pengeluaran") + " " + esc(r.label) + ' sekarang">' +
    (isIn ? "＋ Catat" : "− Catat") + "</button></div></div>";
}
/* Tombol Catat langsung: satu tap mencatat transaksi sebesar nominal
   TERBARU di baris itu (dibaca dari input, walau belum blur/change),
   berlabel nama baris. Saldo & ETA berubah seketika lewat renderAll.
   Nominal 0 tidak dicatat: input difokuskan + pesan jelas.
   Anti dobel-tap: jeda 900ms per baris (tombol hasil render ulang pun
   tetap tertahan guard ini), setelah itu bisa mencatat lagi. */
var lastCatatAt = {};
function recordRow(kind, id, btn) {
  var key = kind + ":" + id, now = Date.now();
  if (lastCatatAt[key] && now - lastCatatAt[key] < 900) return;
  var row = state[kind].filter(function (r) { return r.id === id; })[0];
  if (!row) return;
  var amountInp = document.querySelector('[data-row-amount="' + key + '"]');
  var labelInp = document.querySelector('[data-row-label="' + key + '"]');
  var isTransport = isTransportRow(kind, row);
  var salaryKind = salaryRowKind(kind, row);
  if (!isTransport && !salaryKind && labelInp && labelInp.value.trim()) row.label = labelInp.value.trim();
  var amt = amountInp ? Math.max(0, num(amountInp.value)) : Math.max(0, Number(row.amount) || 0);
  if (isTransport) {
    /* Baris transport = biaya mode aktif. Di mode bensin, nominal
       yang diketik jadi nominal bensin; di mode Trans Jogja nominal
       turunan tarif x hari, jadi yang dicatat biaya aktifnya. */
    var tCatat = sanitizeTransport(state);
    if (tCatat.mode === "bensin") tCatat.bensin = Math.round(amt);
    syncTransportRow(state);
    amt = row.amount;
  } else if (salaryKind) {
    /* Catat per komponen: nominal diketik = komponen rencana terbaru;
       yang dicatat nominal komponen itu (penjualan dimatikan = Rp0,
       tidak dicatat). */
    var salCatat = sanitizeSalary(state);
    salCatat[salaryKind] = Math.round(amt);
    if (salaryKind === "penjualan" && amt > 0) salCatat.penjualanAktif = true;
    syncSalaryRows(state);
    amt = row.amount;
  } else {
    row.amount = amt;
  }
  if (!(amt > 0)) {
    save();
    if (amountInp) {
      amountInp.classList.add("need-amount");
      amountInp.scrollIntoView({ block: "center", behavior: "smooth" });
      amountInp.focus();
      if (amountInp.select) amountInp.select();
      setTimeout(function () { amountInp.classList.remove("need-amount"); }, 1600);
    }
    toast("Nominal masih Rp0", "Isi nominal " + row.label + " dulu, baru tap Catat — Rp0 tidak dicatat.", "⚠️");
    return;
  }
  lastCatatAt[key] = now;
  if (!isTransport && !salaryKind) syncRoadmapFromFinance(roadmapFinanceConcept(kind, row.label), amt);
  if (btn) btn.disabled = true;
  var isIn = kind === "income";
  state.transactions.push({
    id: uid(), amount: isIn ? amt : -amt, note: row.label,
    at: new Date().toISOString()
  });
  save(); renderAll();
  var saldoEl = $("#finSaldo");
  if (saldoEl) { saldoEl.classList.remove("flash"); void saldoEl.offsetWidth; saldoEl.classList.add("flash"); }
  toast((isIn ? "📥 " : "📤 ") + row.label + " tercatat " + (isIn ? "+" : "−") + rp(amt),
    "Saldo sekarang " + rp(saldoNow()) + ". ETA target ikut diperbarui. Salah catat? Hapus di Riwayat Transaksi.",
    isIn ? "📥" : "📤");
}
function renderFinance() {
  renderSalaryCards();
  renderTransportCards();
  renderMealCards();
  renderSavingCards();
  $("#saldoAwal").value = Number(state.saldoAwal) || 0;
  $("#finSaldo").textContent = rp(saldoNow());
  var s = surplus();
  var fs = $("#finSurplus");
  fs.textContent = rp(s); fs.className = "v " + (s >= 0 ? "pos" : "neg");
  $("#finIncome").textContent = rp(sumRows(state.income));
  $("#finExpense").textContent = rp(sumRows(state.expense));
  $("#finWarn").hidden = s > 0;
  $("#incomeList").innerHTML = state.income.map(function (r) { return moneyRowHTML("income", r); }).join("");
  $("#expenseList").innerHTML = state.expense.map(function (r) { return moneyRowHTML("expense", r); }).join("");
  bindMoneyRows();
  var eta = etaNow();
  $("#targetList").innerHTML = state.targets.map(function (t, i) {
    return targetRowHTML(t, eta[i]);
  }).join("");
  var th = $("#targetHint");
  if (th) th.innerHTML = "Urutan alokasi: <b>" +
    state.targets.map(function (t) { return esc(t.label); }).join(" → ") +
    "</b>. Nama dan nominal tiap target bisa diedit — termasuk target terakhir, boleh diganti tujuan lain apa pun. " +
    "Saldo awal hanya dihitung sekali; ETA berubah mengikuti editmu. Estimasi dari saldo sekarang + surplus yang mengalir terus.";
  bindTargetInputs();
  renderTx();
}
function bindMoneyRows() {
  $$("[data-row-label]").forEach(function (inp) {
    inp.onchange = function () {
      var p = inp.getAttribute("data-row-label").split(":");
      var row = state[p[0]].filter(function (r) { return r.id === p[1]; })[0];
      if (row && salaryRowKind(p[0], row)) {
        toast("Nama baris komponen kontrak tetap 💼",
          "Baris Insentif Kegiatan / Penjualan XL mengikuti kartu Pemasukan acuan kontrak.", "💼");
        renderAll();
      } else if (row && isTransportRow(p[0], row)) {
        toast("Nama baris transport mengikuti mode 🛵",
          "Ganti mode Bensin / Trans Jogja di kartu Transport — nama baris ini menyesuaikan sendiri.", "🛵");
        renderAll();
      } else if (row) { row.label = inp.value.trim() || row.label; save(); }
    };
  });
  $$("[data-row-amount]").forEach(function (inp) {
    inp.onchange = function () {
      var p = inp.getAttribute("data-row-amount").split(":");
      var row = state[p[0]].filter(function (r) { return r.id === p[1]; })[0];
      var salKindEdit = row ? salaryRowKind(p[0], row) : null;
      if (row && salKindEdit) {
        var salEdit2 = sanitizeSalary(state);
        salEdit2[salKindEdit] = Math.round(Math.max(0, num(inp.value)));
        if (salKindEdit === "penjualan" && salEdit2.penjualan > 0) salEdit2.penjualanAktif = true;
        syncSalaryRows(state);
        save(); renderAll();
        toast("Komponen pemasukan diperbarui 💼",
          "Total rencana " + rp(salaryTotal()) + "/bln — Roadmap & kartu Pemasukan ikut berubah, surplus sekarang " + rp(surplus()) + "/bln.", "💼");
      } else if (row && isTransportRow(p[0], row)) {
        var tEdit = sanitizeTransport(state);
        if (tEdit.mode === "bensin") {
          /* Edit bensin di Keuangan -> Roadmap & kartu Transport ikut. */
          tEdit.bensin = Math.round(Math.max(0, num(inp.value)));
          syncTransportRow(state);
          save(); renderAll();
          toast("Bensin jadi " + rp(tEdit.bensin) + "/bln ⛽",
            "Roadmap & kartu Transport ikut berubah — surplus sekarang " + rp(surplus()) + "/bln.", "⛽");
        } else {
          toast("Biaya Trans Jogja hasil hitung 🚌",
            rp(tEdit.tjTarif) + " × " + tEdit.tjHari + " hari = " + rp(tjMonthlyCost(tEdit)) +
            "/bln. Edit tarif / hari kerja di kartu Transport, bukan nominal baris ini.", "🚌");
          renderAll();
        }
      } else if (row) {
        row.amount = Math.max(0, num(inp.value));
        /* Edit nyata di Keuangan -> nominal Roadmap konsep sama ikut. */
        syncRoadmapFromFinance(roadmapFinanceConcept(p[0], row.label), row.amount);
        save(); renderAll();
      }
    };
  });
  $$("[data-row-del]").forEach(function (btn) {
    btn.onclick = function () {
      var p = btn.getAttribute("data-row-del").split(":");
      var rowDel = state[p[0]].filter(function (r) { return r.id === p[1]; })[0];
      if (rowDel && salaryRowKind(p[0], rowDel)) {
        toast("Baris komponen kontrak tidak bisa dihapus 💼",
          "Baris ini menggerakkan surplus/ETA dari acuan kontrak. Mau skenario aman? Matikan insentif penjualan di kartu Pemasukan, atau edit nominalnya jadi 0.", "💼");
        return;
      }
      if (rowDel && isTransportRow(p[0], rowDel)) {
        toast("Baris transport tidak bisa dihapus 🛵",
          "Baris ini yang menggerakkan surplus/ETA dari mode Bensin / Trans Jogja. Mau Rp0? Edit nominal bensin / tarifnya jadi 0 di kartu Transport.", "🛵");
        return;
      }
      state[p[0]] = state[p[0]].filter(function (r) { return r.id !== p[1]; });
      save(); renderAll();
    };
  });
  $$("[data-row-catat]").forEach(function (btn) {
    btn.onclick = function () {
      var p = btn.getAttribute("data-row-catat").split(":");
      recordRow(p[0], p[1], btn);
    };
  });
}
/* Baris target editable (nama + nominal) — dipakai Keuangan & Gadget.
   Label dashboard/gadget mengikuti nama hasil edit karena semua
   membaca state.targets yang sama. Aman di 0, saldo awal tidak
   ikut berubah/dobel saat target diedit. */
function targetRowHTML(t, e) {
  return '<div class="target-row"><div class="target-row-top"><span aria-hidden="true">' +
    esc(t.icon || "🎯") + '</span><div class="grow">' +
    '<input type="text" value="' + esc(t.label) + '" data-target-label="' + t.id +
    '" aria-label="Nama target"></div>' +
    '<button class="delbtn" data-target-del="' + t.id + '" aria-label="Hapus target ' +
    esc(t.label) + '">🗑</button></div>' +
    '<div class="bar"><i style="width:' + e.pct.toFixed(1) + '%"></i></div>' +
    '<div class="meta">Terkumpul ' + rp(e.allocated) + " / " + rp(t.amount) +
    " (" + e.pct.toFixed(0) + "%)" +
    (e.needCumulative > 0 ? " · kurang " + rp(e.needCumulative) : "") +
    " · ETA <b>" + esc(e.etaLabel) + "</b></div>" +
    '<div class="target-row-bottom"><div class="money-wrap"><span>Rp</span>' +
    '<input type="number" inputmode="numeric" min="0" step="50000" value="' + (Number(t.amount) || 0) +
    '" data-target-amount="' + t.id + '" aria-label="Nominal target ' + esc(t.label) + '"></div></div></div>';
}
function bindTargetInputs() {
  $$("[data-target-label]").forEach(function (inp) {
    inp.onchange = function () {
      var t = state.targets.filter(function (x) { return x.id === inp.getAttribute("data-target-label"); })[0];
      if (t) {
        t.label = inp.value.trim() || t.label;
        save(); renderAll();
        toast("Nama target diubah 🎯", "Target sekarang: " + t.label + ". Dashboard & Gadget ikut menyesuaikan.", "🎯");
      }
    };
  });
  $$("[data-target-amount]").forEach(function (inp) {
    inp.onchange = function () {
      var t = state.targets.filter(function (x) { return x.id === inp.getAttribute("data-target-amount"); })[0];
      if (t) {
        t.amount = Math.max(0, num(inp.value));
        syncRoadmapFromFinance(roadmapTargetConcept(t.id), t.amount);
        save(); renderAll();
      }
    };
  });
  $$("[data-target-del]").forEach(function (btn) {
    btn.onclick = function () {
      if (state.targets.length <= 1) {
        toast("Minimal satu target", "Target terakhir tidak bisa dihapus — edit saja nama & nominalnya jadi tujuan lain.", "⚠️");
        return;
      }
      var t = state.targets.filter(function (x) { return x.id === btn.getAttribute("data-target-del"); })[0];
      if (!confirm("Hapus target \"" + (t ? t.label : "") + "\" dari waterfall?")) return;
      state.targets = state.targets.filter(function (x) { return x.id !== btn.getAttribute("data-target-del"); });
      save(); renderAll();
    };
  });
}
function renderTx() {
  var box = $("#txList");
  if (!state.transactions.length) { box.innerHTML = '<p class="muted small">Belum ada transaksi.</p>'; return; }
  box.innerHTML = state.transactions.slice().reverse().map(function (t) {
    var d = new Date(t.at);
    return '<div class="rowline"><div class="grow"><div class="name">' + esc(t.note || "Transaksi") + "</div>" +
      '<div class="meta">' + d.getDate() + " " + MONTHS_ID[d.getMonth()] + " " + d.getFullYear() + "</div></div>" +
      '<div class="amt ' + (t.amount >= 0 ? "pos" : "neg") + '">' + (t.amount >= 0 ? "+" : "") + rp(t.amount) + "</div>" +
      '<button class="delbtn" data-tx-del="' + t.id + '" aria-label="Hapus transaksi">🗑</button></div>';
  }).join("");
  $$("[data-tx-del]").forEach(function (btn) {
    btn.onclick = function () {
      state.transactions = state.transactions.filter(function (t) { return t.id !== btn.getAttribute("data-tx-del"); });
      save(); renderAll();
    };
  });
}
function initFinance() {
  $("#saldoAwal").onchange = function () {
    state.saldoAwal = Math.max(0, num(this.value)); save(); renderAll();
  };
  $("#qtIn").onclick = function () { qtType = 1; this.classList.add("on"); $("#qtOut").classList.remove("on"); };
  $("#qtOut").onclick = function () { qtType = -1; this.classList.add("on"); $("#qtIn").classList.remove("on"); };
  $("#qtAdd").onclick = function () {
    var amt = num($("#qtAmount").value);
    if (amt <= 0) { toast("Nominal kosong", "Isi nominal transaksi dulu ya.", "⚠️"); return; }
    state.transactions.push({
      id: uid(), amount: qtType * amt,
      note: $("#qtNote").value.trim() || (qtType > 0 ? "Pemasukan" : "Pengeluaran"),
      at: new Date().toISOString()
    });
    $("#qtAmount").value = ""; $("#qtNote").value = "";
    save(); renderAll();
    toast("Transaksi tercatat", "Saldo sekarang " + rp(saldoNow()) + ". ETA target ikut diperbarui.", qtType > 0 ? "📥" : "📤");
  };
  $$("[data-add-row]").forEach(function (btn) {
    btn.onclick = function () {
      var kind = btn.getAttribute("data-add-row");
      state[kind].push({ id: uid(), label: kind === "income" ? "Pemasukan baru" : "Pengeluaran baru", amount: 0 });
      save(); renderAll();
    };
  });
  var targetAdd = $("#targetAdd");
  if (targetAdd) targetAdd.onclick = function () {
    state.targets.push({ id: uid(), label: "Target baru", icon: "🎯", amount: 0 });
    save(); renderAll();
    toast("Target ditambah 🎯", "Edit nama & nominalnya — urutannya paling akhir di waterfall.", "🎯");
  };
}
;
"use strict";
/* ---------- Diet ---------- */
function addFood(name, gram, kcal, protein) {
  ensureToday();
  state.day.foodLog.push({
    id: uid(), name: name, gram: Math.round(num(gram)),
    kcal: Math.round(num(kcal)), protein: Math.round(num(protein) * 10) / 10,
    at: new Date().toISOString()
  });
  save(); renderAll();
  var tot = dayTotals();
  toast("Tercatat 🍽️", name + " — total hari ini " + Math.round(tot.kcal) + " kkal, " +
    Math.round(tot.protein) + " g protein.", "🥗");
}
function weighCalc() {
  var f = state.foods.filter(function (x) { return x.id === $("#weighFood").value; })[0];
  var g = num($("#weighGram").value);
  if (!f) return null;
  return { food: f, gram: g, kcal: f.kcal * g / 100, protein: f.protein * g / 100 };
}
function renderWeigh() {
  var sel = $("#weighFood"), cur = sel.value;
  sel.innerHTML = state.foods.map(function (f) {
    return '<option value="' + f.id + '">' + esc(f.name) + "</option>";
  }).join("");
  if (cur && state.foods.some(function (f) { return f.id === cur; })) sel.value = cur;
  var c = weighCalc();
  $("#weighResult").innerHTML = c
    ? "<b>" + esc(c.food.name) + " " + c.gram + " g</b> ≈ <b>" + Math.round(c.kcal) +
      " kkal</b> · protein <b>" + (Math.round(c.protein * 10) / 10) + " g</b>"
    : "Pilih makanan dulu.";
}
var PRESETS = [
  { label: "🍚 Nasi 150 g", find: "Nasi", gram: 150 },
  { label: "🍗 Dada ayam 120 g", find: "Dada ayam", gram: 120 },
  { label: "🥚 Telur 2 butir (100 g)", find: "Telur", gram: 100 },
  { label: "🍌 Pisang 100 g", find: "Pisang", gram: 100 },
  { label: "🧈 Tempe 80 g", find: "Tempe", gram: 80 },
  { label: "🥦 Sayur tumis 100 g", find: "Sayur", gram: 100 }
];
function renderDiet() {
  ensureToday();
  renderWeigh();
  $("#presetChips").innerHTML = PRESETS.map(function (p, i) {
    return '<button class="chip" data-preset="' + i + '">' + p.label + "</button>";
  }).join("");
  $$("[data-preset]").forEach(function (btn) {
    btn.onclick = function () {
      var p = PRESETS[Number(btn.getAttribute("data-preset"))];
      var f = state.foods.filter(function (x) { return x.name.indexOf(p.find) === 0; })[0] ||
              state.foods.filter(function (x) { return x.name.indexOf(p.find) >= 0; })[0];
      if (!f) { toast("Makanan tidak ada di database", "Tambahkan dulu di Database Nutrisi.", "⚠️"); return; }
      addFood(f.name, p.gram, f.kcal * p.gram / 100, f.protein * p.gram / 100);
    };
  });
  var tot = dayTotals();
  $("#foodLogTotal").textContent = Math.round(tot.kcal) + " kkal · " + Math.round(tot.protein) + " g protein";
  var log = $("#foodLog");
  if (!state.day.foodLog.length) {
    log.innerHTML = '<p class="muted small">Belum ada makanan tercatat hari ini.</p>';
  } else {
    log.innerHTML = state.day.foodLog.slice().reverse().map(function (f) {
      return '<div class="rowline"><div class="grow"><div class="name">' + esc(f.name) +
        (f.gram ? ' <span class="muted small">(' + f.gram + " g)</span>" : "") + "</div>" +
        '<div class="meta">' + Math.round(f.kcal) + " kkal · protein " + f.protein + " g</div></div>" +
        '<button class="delbtn" data-food-del="' + f.id + '" aria-label="Hapus catatan makanan">🗑</button></div>';
    }).join("");
    $$("[data-food-del]").forEach(function (btn) {
      btn.onclick = function () {
        state.day.foodLog = state.day.foodLog.filter(function (f) { return f.id !== btn.getAttribute("data-food-del"); });
        save(); renderAll();
      };
    });
  }
  renderBahan();
  renderRecipes(recipeFilter);
  renderShopping();
  renderFoodDb();
  var key = $("#geminiKey");
  if (document.activeElement !== key) key.value = state.geminiKey || "";
}
var recipeFilter = "semua";
function renderRecipes(filter) {
  var list = RECIPES.filter(function (r) { return filter === "semua" || r.cat === filter; });
  $("#recipeGrid").innerHTML = list.map(function (r) {
    var idx = RECIPES.indexOf(r);
    return '<div class="card" style="background:rgba(4,8,16,.4)"><h3>' + r.icon + " " + esc(r.name) + "</h3>" +
      '<span class="pill amber">' + r.kcal + ' kkal</span> <span class="pill green">protein ' + r.protein + ' g</span>' +
      '<p class="hint mt" style="margin-bottom:4px"><b>Bahan:</b> ' + r.bahan.map(esc).join(" · ") + "</p>" +
      '<ul class="tight">' + r.langkah.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>" +
      '<button class="btn green block" data-recipe-add="' + idx + '">🍽️ Catat ke Hari Ini</button></div>';
  }).join("");
  $$("[data-recipe-add]").forEach(function (btn) {
    btn.onclick = function () {
      var r = RECIPES[Number(btn.getAttribute("data-recipe-add"))];
      addFood(r.name, 0, r.kcal, r.protein);
    };
  });
}
/* ---------- Kebutuhan Bahan (daftar saja) ----------
   List tier seimbang 10 bahan: jumlah per minggu, sebulan = 4x mingguan.
   Tanpa harga, tanpa edit, tanpa sinkron ke checklist belanja. */
var BAHAN_LIST = [
  { name: "Beras", qty: 1.5, unit: "kg" },
  { name: "Dada ayam fillet", qty: 1.25, unit: "kg" },
  { name: "Telur", qty: 1, unit: "kg" },
  { name: "Tempe", qty: 5, unit: "papan" },
  { name: "Ikan kembung / tongkol", qty: 0.5, unit: "kg" },
  { name: "Tahu", qty: 0.5, unit: "kg" },
  { name: "Sayur campur (sawi/kol/wortel/buncis)", qty: 1.5, unit: "kg" },
  { name: "Pisang", qty: 0.75, unit: "kg" },
  { name: "Bawang + cabai + bumbu dapur", qty: 1, unit: "paket" },
  { name: "Minyak goreng", qty: 0.25, unit: "L" }
];
var bahanView = "1"; /* "1".."4" = minggu ke-n, "month" = sebulan */
function fmtQty(n) { return String(Math.round(n * 100) / 100).replace(".", ","); }
function renderBahan() {
  var month = bahanView === "month", mult = month ? 4 : 1;
  $$("#bahanViewSeg [data-bahan-view]").forEach(function (btn) {
    btn.classList.toggle("on", btn.getAttribute("data-bahan-view") === bahanView);
    btn.onclick = function () { bahanView = btn.getAttribute("data-bahan-view"); renderBahan(); };
  });
  $("#bahanViewNote").textContent = month
    ? "Menampilkan total sebulan (4 minggu): jumlah = 4\u00d7 kebutuhan seminggu."
    : "Menampilkan kebutuhan Minggu " + bahanView + " \u2014 sama tiap minggu, sebulan tinggal dikali 4.";
  $("#bahanList").innerHTML = BAHAN_LIST.map(function (b) {
    var shown = fmtQty(b.qty * mult) + " " + b.unit;
    var other = month
      ? "per minggu: " + fmtQty(b.qty) + " " + b.unit
      : "sebulan: " + fmtQty(b.qty * 4) + " " + b.unit;
    return '<div class="rowline bahan-item"><div class="grow"><div class="name">' + esc(b.name) +
      '</div><div class="meta">' + other + '</div></div>' +
      '<div class="amt">' + shown + (month ? " / sebulan" : " / minggu") + "</div></div>";
  }).join("");
}
function renderShopping() {
  var cats = [];
  state.shopping.forEach(function (s) { if (cats.indexOf(s.cat) < 0) cats.push(s.cat); });
  $("#shopList").innerHTML = cats.map(function (cat) {
    return '<h3 class="mt">' + esc(cat) + "</h3>" + state.shopping
      .filter(function (s) { return s.cat === cat; })
      .map(function (s) {
        return '<div class="rowline"><label class="check ' + (s.done ? "done" : "") +
          '" style="flex:1;padding:0"><input type="checkbox" data-shop-check="' + s.id + '"' +
          (s.done ? " checked" : "") + '><span class="grow name">' + esc(s.name) + "</span></label>" +
          '<div style="width:132px;flex:0 0 132px"><div class="money-wrap"><span>Rp</span>' +
          '<input type="number" inputmode="numeric" min="0" step="1000" value="' + (Number(s.price) || 0) +
          '" data-shop-price="' + s.id + '" aria-label="Harga"></div></div>' +
          '<button class="delbtn" data-shop-del="' + s.id + '" aria-label="Hapus item">🗑</button></div>';
      }).join("");
  }).join("");
  var total = state.shopping.reduce(function (a, s) { return a + (Number(s.price) || 0); }, 0);
  var boughtItems = state.shopping.filter(function (s) { return s.done; });
  var bought = boughtItems.reduce(function (a, s) { return a + (Number(s.price) || 0); }, 0);
  $("#shopTotal").textContent = rp(total);
  $("#shopBought").textContent = rp(bought);
  $("#shopProgress").textContent = boughtItems.length + "/" + state.shopping.length;
  $("#shopBar").style.width = (state.shopping.length ? boughtItems.length / state.shopping.length * 100 : 0) + "%";
  $$("[data-shop-check]").forEach(function (cb) {
    cb.onchange = function () {
      var s = state.shopping.filter(function (x) { return x.id === cb.getAttribute("data-shop-check"); })[0];
      if (s) { s.done = cb.checked; save(); renderShopping(); }
    };
  });
  $$("[data-shop-price]").forEach(function (inp) {
    inp.onchange = function () {
      var s = state.shopping.filter(function (x) { return x.id === inp.getAttribute("data-shop-price"); })[0];
      if (s) { s.price = Math.max(0, num(inp.value)); save(); renderShopping(); }
    };
  });
  $$("[data-shop-del]").forEach(function (btn) {
    btn.onclick = function () {
      state.shopping = state.shopping.filter(function (x) { return x.id !== btn.getAttribute("data-shop-del"); });
      save(); renderShopping();
    };
  });
}
function renderFoodDb() {
  $("#foodDbList").innerHTML =
    '<div class="rowline muted small"><div class="grow">Makanan</div><div style="width:74px;flex:0 0 74px;text-align:center">kkal/100g</div><div style="width:74px;flex:0 0 74px;text-align:center">protein/100g</div><div style="width:48px"></div></div>' +
    state.foods.map(function (f) {
      return '<div class="rowline"><div class="grow"><input type="text" value="' + esc(f.name) +
        '" data-food-name="' + f.id + '" aria-label="Nama makanan"></div>' +
        '<div style="width:74px;flex:0 0 74px"><input type="number" inputmode="numeric" min="0" step="1" value="' +
        f.kcal + '" data-food-kcal="' + f.id + '" aria-label="Kalori per 100 gram"></div>' +
        '<div style="width:74px;flex:0 0 74px"><input type="number" inputmode="decimal" min="0" step="0.1" value="' +
        f.protein + '" data-food-protein="' + f.id + '" aria-label="Protein per 100 gram"></div>' +
        '<button class="delbtn" data-fooddb-del="' + f.id + '" aria-label="Hapus makanan">🗑</button></div>';
    }).join("");
  function bind(attr, field, isNum) {
    $$("[" + attr + "]").forEach(function (inp) {
      inp.onchange = function () {
        var f = state.foods.filter(function (x) { return x.id === inp.getAttribute(attr); })[0];
        if (f) { f[field] = isNum ? Math.max(0, num(inp.value)) : (inp.value.trim() || f[field]); save(); renderWeigh(); }
      };
    });
  }
  bind("data-food-name", "name", false);
  bind("data-food-kcal", "kcal", true);
  bind("data-food-protein", "protein", true);
  $$("[data-fooddb-del]").forEach(function (btn) {
    btn.onclick = function () {
      state.foods = state.foods.filter(function (x) { return x.id !== btn.getAttribute("data-fooddb-del"); });
      save(); renderDiet();
    };
  });
}

/* ---------- AI Food Scan (Gemini) ---------- */
var scanImageBase64 = null;
function setScanStatus(msg, kind) {
  var el = $("#scanStatus");
  el.className = "note mt " + (kind || "blue");
  el.innerHTML = msg;
}
/* Satu jalur masuk foto untuk jepretan kamera langsung DAN upload file:
   kompres maks 800px sudah dilakukan pemanggil, di sini foto masuk ke
   scanImageBase64 + thumbnail + status yang sama persis. */
function setScanPhoto(dataUrl) {
  scanImageBase64 = dataUrl.split(",")[1];
  var prev = $("#previewImg");
  prev.src = dataUrl; prev.style.display = "block";
  setScanStatus("Foto siap (dikompres maks 800px). " +
    (state.geminiKey ? "Tekan <b>Analisis dengan AI</b>." :
      "Belum ada API key — isi key untuk analisis AI, atau catat manual lewat Timbang &amp; Catat."), "green");
}

/* ---------- Kamera langsung realtime (getUserMedia) ----------
   Kamera HANYA menyala atas tap tombol "Kamera Langsung" — tidak pernah
   otomatis saat halaman/tab dibuka. Semua track dihentikan saat jepret,
   tutup/batal, pindah tab, atau halaman disembunyikan/ditutup. */
var cameraStream = null;
var cameraFacing = "environment"; /* kamera belakang di HP */
var cameraSession = 0;            /* token anti-bocor stream saat buka/tutup cepat */
var cameraStarting = false;
function setCameraStatus(msg) {
  var el = $("#cameraStatus");
  if (el) el.textContent = msg;
}
function stopCameraTracks() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(function (track) {
      try { track.stop(); } catch (e) {}
    });
    cameraStream = null;
  }
  var video = $("#cameraVideo");
  if (video) { try { video.pause(); } catch (e) {} video.srcObject = null; }
  var live = $("#cameraLive");
  if (live) live.hidden = true;
}
function closeLiveCamera() {
  cameraSession++; /* batalkan permintaan getUserMedia yang masih pending */
  cameraStarting = false;
  stopCameraTracks();
  var panel = $("#cameraPanel");
  if (panel) panel.hidden = true;
  setCameraStatus("Kamera mati.");
}
function cameraFallbackMessage(reason) {
  return reason + "<br>Tidak masalah — pakai jalur cadangan di bawah: " +
    "<b>Pilih dari Galeri / Foto via Kamera Bawaan</b>, hasilnya masuk ke analisis yang sama.";
}
function showCameraFallback(reason) {
  closeLiveCamera();
  setScanStatus(cameraFallbackMessage(reason), "");
}
function cameraErrorReason(err) {
  var name = err && err.name;
  if (name === "NotAllowedError" || name === "SecurityError")
    return "🚫 <b>Izin kamera ditolak.</b> Izinkan kamera untuk situs ini di pengaturan browser " +
      "(ikon gembok/kamera di bilah alamat → Izin situs → Kamera → Izinkan), lalu ketuk <b>Kamera Langsung</b> lagi.";
  if (name === "NotFoundError" || name === "OverconstrainedError")
    return "📷 <b>Kamera tidak ditemukan</b> di perangkat ini, atau kamera yang diminta tidak tersedia.";
  if (name === "NotReadableError" || name === "AbortError")
    return "📷 <b>Kamera sedang dipakai aplikasi lain</b> atau gagal dibuka. Tutup aplikasi kamera lain, lalu coba lagi.";
  return "📷 <b>Kamera langsung gagal dibuka</b>" + (name ? " (" + esc(name) + ")" : "") + ". Coba lagi sebentar lagi.";
}
function openLiveCamera(facing, opts) {
  opts = opts || {};
  if (cameraStarting) return Promise.resolve(false);
  if (window.isSecureContext === false) {
    if (!opts.silent) showCameraFallback(
      "🔒 <b>Kamera langsung butuh konteks aman (HTTPS atau localhost).</b> " +
      "Halaman ini dibuka lewat koneksi yang tidak aman, jadi browser memblokir kamera realtime.");
    return Promise.resolve(false);
  }
  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
    if (!opts.silent) showCameraFallback(
      "📷 <b>Browser ini tidak mendukung kamera langsung</b> (getUserMedia tidak tersedia). " +
      "Coba browser modern seperti Chrome, atau pakai jalur cadangan di bawah.");
    return Promise.resolve(false);
  }
  var session = ++cameraSession;
  cameraStarting = true;
  cameraFacing = facing || "environment";
  var panel = $("#cameraPanel"), video = $("#cameraVideo");
  if (panel) panel.hidden = false;
  var live = $("#cameraLive");
  if (live) live.hidden = true;
  setCameraStatus("Membuka kamera " + (cameraFacing === "user" ? "depan" : "belakang") +
    "… izinkan akses kamera bila browser bertanya.");
  ["#cameraCaptureBtn", "#cameraSwitchBtn"].forEach(function (sel) {
    var b = $(sel); if (b) b.disabled = true;
  });
  return navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: { ideal: cameraFacing },
      width: { ideal: 1280 },
      height: { ideal: 720 }
    },
    audio: false
  }).then(function (stream) {
    if (session !== cameraSession) {
      /* Pengguna sudah menutup/pindah tab selagi izin diproses: matikan segera. */
      stream.getTracks().forEach(function (track) { try { track.stop(); } catch (e) {} });
      return false;
    }
    cameraStream = stream;
    stream.getTracks().forEach(function (track) {
      if (track.addEventListener) track.addEventListener("ended", function () {
        if (cameraStream === stream) {
          stopCameraTracks();
          setCameraStatus("Kamera berhenti (diputus sistem/perangkat). Ketuk Kamera Langsung untuk membuka lagi.");
        }
      });
    });
    if (video) {
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      var played = video.play && video.play();
      if (played && played.catch) played.catch(function () { /* autoplay muted+playsInline; abaikan penolakan sesaat */ });
    }
    if (live) live.hidden = false;
    setCameraStatus("Kamera " + (cameraFacing === "user" ? "depan" : "belakang") +
      " aktif. Posisikan makanan + display SF-400 di dalam bingkai, lalu tekan Jepret.");
    return true;
  }).catch(function (err) {
    if (session !== cameraSession) return false;
    if (!opts.silent) showCameraFallback(cameraErrorReason(err));
    return false;
  }).finally(function () {
    if (session === cameraSession) cameraStarting = false;
    ["#cameraCaptureBtn", "#cameraSwitchBtn"].forEach(function (sel) {
      var b = $(sel); if (b) b.disabled = false;
    });
  });
}
function switchLiveCamera() {
  if (cameraStarting) return;
  var previous = cameraFacing;
  var next = previous === "environment" ? "user" : "environment";
  stopCameraTracks();
  openLiveCamera(next, { silent: true }).then(function (ok) {
    if (ok) return;
    /* Kamera tujuan tidak ada/gagal: kembali ke kamera sebelumnya. */
    return openLiveCamera(previous, { silent: true }).then(function (restored) {
      if (restored) {
        setCameraStatus("Ganti kamera tidak didukung di perangkat ini — tetap memakai kamera " +
          (previous === "user" ? "depan" : "belakang") + ".");
      } else {
        showCameraFallback("📷 <b>Ganti kamera gagal</b> dan kamera sebelumnya tidak bisa dibuka lagi.");
      }
    });
  });
}
function captureLivePhoto() {
  var video = $("#cameraVideo");
  if (!cameraStream || !video || !video.videoWidth || !video.videoHeight) {
    setCameraStatus("Kamera belum siap — tunggu pratinjau muncul, lalu tekan Jepret lagi.");
    return;
  }
  var scale = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight));
  var canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
  canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
  canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
  var dataUrl = canvas.toDataURL("image/jpeg", 0.82);
  closeLiveCamera(); /* jepret = semua track berhenti */
  setScanPhoto(dataUrl);
}
function initLiveCamera() {
  $("#cameraOpenBtn").onclick = function () { openLiveCamera("environment"); };
  $("#cameraCloseBtn").onclick = function () {
    closeLiveCamera();
    setScanStatus("Kamera ditutup. Ketuk <b>Kamera Langsung</b> untuk membuka lagi, atau pakai " +
      "<b>Pilih dari Galeri / Foto via Kamera Bawaan</b> di bawah.", "blue");
  };
  $("#cameraSwitchBtn").onclick = switchLiveCamera;
  $("#cameraCaptureBtn").onclick = captureLivePhoto;
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) closeLiveCamera();
  });
  window.addEventListener("pagehide", closeLiveCamera);
}
function initDiet() {
  initLiveCamera();
  $("#weighFood").onchange = renderWeigh;
  $("#weighGram").oninput = renderWeigh;
  $("#weighAdd").onclick = function () {
    var c = weighCalc();
    if (!c || c.gram <= 0) { toast("Gram belum diisi", "Isi berat makanan dalam gram dulu.", "⚠️"); return; }
    addFood(c.food.name, c.gram, c.kcal, c.protein);
  };
  $$("#recipeFilter .chip").forEach(function (chip) {
    chip.onclick = function () {
      recipeFilter = chip.getAttribute("data-rf");
      $$("#recipeFilter .chip").forEach(function (c) { c.classList.toggle("on", c === chip); });
      renderRecipes(recipeFilter);
    };
  });
  $("#shopAdd").onclick = function () {
    var name = prompt("Nama item belanja baru:");
    if (!name) return;
    var cat = prompt("Kategori (Protein / Karbohidrat / Sayur & Buah / Bumbu & Lainnya):", "Protein") || "Lainnya";
    state.shopping.push({ id: uid(), cat: cat, name: name, price: 0, done: false });
    save(); renderShopping();
  };
  $("#shopReset").onclick = function () {
    state.shopping.forEach(function (s) { s.done = false; });
    save(); renderShopping();
  };
  $("#foodDbAdd").onclick = function () {
    var name = prompt("Nama makanan baru:");
    if (!name) return;
    state.foods.push({ id: uid(), name: name, kcal: 100, protein: 5 });
    save(); renderDiet();
    toast("Ditambahkan", "Atur kalori & protein per 100 g-nya di database.", "📚");
  };
  $("#geminiKey").onchange = function () {
    state.geminiKey = this.value.trim(); save();
    toast(state.geminiKey ? "API key tersimpan 🔐" : "API key dihapus",
      state.geminiKey ? "Hanya di perangkat ini — tidak ikut tersimpan ke database." : "Jalur manual tetap berfungsi penuh.", "🔐");
  };
  $("#scanFile").onchange = function () {
    var file = this.files && this.files[0];
    if (!file) return;
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var scale = Math.min(1, 800 / Math.max(img.width, img.height));
      var canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      var dataUrl = canvas.toDataURL("image/jpeg", 0.82);
      URL.revokeObjectURL(url);
      setScanPhoto(dataUrl);
    };
    img.onerror = function () { setScanStatus("Foto tidak bisa dibaca. Coba foto lain ya.", ""); };
    img.src = url;
  };
  $("#scanBtn").onclick = runGeminiScan;
  $("#scanAdd").onclick = function () {
    var name = $("#scanName").value.trim();
    var kcal = num($("#scanKcal").value), protein = num($("#scanProtein").value);
    if (!name || kcal <= 0) {
      toast("Hasil belum lengkap", "Isi nama makanan & kalori (boleh manual) sebelum dicatat.", "⚠️");
      return;
    }
    addFood(name, num($("#scanGramOut").value), kcal, protein);
  };
}
function runGeminiScan() {
  var key = (state.geminiKey || "").trim();
  if (!key) {
    setScanStatus("<b>Belum ada Gemini API Key.</b> Tempel key dari Google AI Studio di kolom atas untuk analisis AI. " +
      "Tanpa key pun kamu tetap bisa mencatat penuh lewat <b>Timbang &amp; Catat</b> atau isi hasil manual di bawah.", "");
    toast("API key belum diisi", "Jalur manual tetap berfungsi penuh.", "🔑");
    return;
  }
  if (!scanImageBase64) {
    setScanStatus("Ambil foto dulu ya — ketuk <b>Kamera Langsung</b> untuk pratinjau realtime, atau <b>Pilih dari Galeri / Foto via Kamera Bawaan</b> (usahakan layar timbangan SF-400 ikut terlihat).", "");
    return;
  }
  var gramManual = num($("#scanGram").value);
  setScanStatus("🤖 AI sedang menganalisis foto… tunggu sebentar.", "blue");
  $("#scanBtn").disabled = true;
  var promptText =
    "Kamu ahli gizi. Lihat foto makanan ini. Jika ada layar timbangan digital (mis. SF-400) yang terbaca, " +
    "baca angka gramnya. " + (gramManual > 0 ? "Pengguna menimbang manual: " + gramManual + " gram, pakai angka ini. " : "") +
    "Kenali makanan/minumannya dan perkirakan nutrisi total untuk porsi pada foto. " +
    "Balas HANYA JSON valid tanpa markdown, format: " +
    '{"nama_makanan":"...","gram_terbaca":0,"kalori":0,"protein":0,"catatan":"..."} ' +
    "gram_terbaca = angka gram dari timbangan bila terbaca, selain itu estimasi berat porsi. " +
    "kalori dalam kkal, protein dalam gram, keduanya angka (bukan string). Bahasa Indonesia.";
  fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(key), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [
        { text: promptText },
        { inline_data: { mime_type: "image/jpeg", data: scanImageBase64 } }
      ] }],
      generationConfig: { temperature: 0.2, responseMimeType: "application/json" }
    })
  }).then(function (res) {
    if (!res.ok) {
      return res.text().then(function (t) {
        throw new Error("API menjawab " + res.status + (res.status === 400 || res.status === 403
          ? " — kemungkinan API key salah/belum aktif." : res.status === 429
          ? " — kuota gratis sedang habis, coba lagi nanti." : "."));
      });
    }
    return res.json();
  }).then(function (data) {
    var text = "";
    try { text = data.candidates[0].content.parts.map(function (p) { return p.text || ""; }).join(""); } catch (e) {}
    var json = JSON.parse(text.replace(/```json|```/g, "").trim());
    $("#scanName").value = json.nama_makanan || "";
    $("#scanGramOut").value = gramManual > 0 ? gramManual : (json.gram_terbaca || "");
    $("#scanKcal").value = json.kalori || "";
    $("#scanProtein").value = json.protein || "";
    setScanStatus("✅ AI mengenali: <b>" + esc(json.nama_makanan || "makanan") + "</b>" +
      (json.catatan ? " — " + esc(json.catatan) : "") +
      "<br>Periksa &amp; edit angkanya bila perlu, lalu tekan <b>Catat Hasil Ini</b>.", "green");
  }).catch(function (err) {
    setScanStatus("😅 Analisis AI gagal: " + esc(err.message || "koneksi bermasalah") +
      "<br>Tidak apa-apa — catat manual lewat <b>Timbang &amp; Catat</b>, hasilnya sama-sama tercatat.", "");
  }).finally(function () { $("#scanBtn").disabled = false; });
}
;
"use strict";
/* ---------- Gym & Skincare ---------- */
var weightChartObj = null;
function sortedWeights() {
  return state.weightLog.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
}
function drawWeightChart() {
  var canvas = $("#weightChart");
  if (!canvas) return;
  var data = sortedWeights();
  if (window.Chart) {
    if (weightChartObj) weightChartObj.destroy();
    weightChartObj = new Chart(canvas, {
      type: "line",
      data: {
        labels: data.map(function (w) { return w.date.slice(5); }),
        datasets: [{
          label: "Berat (kg)", data: data.map(function (w) { return w.kg; }),
          borderColor: "#8b5cf6", backgroundColor: "rgba(139,92,246,.25)",
          fill: true, tension: 0.35, pointBackgroundColor: "#38bdf8", pointRadius: 4
        }, {
          label: "Target atas 72 kg", data: data.map(function () { return 72; }),
          borderColor: "#34d399", borderDash: [6, 6], pointRadius: 0, fill: false
        }]
      },
      options: {
        responsive: false, maintainAspectRatio: false,
        plugins: { legend: { labels: { color: "#9aa7c2" } } },
        scales: {
          x: { ticks: { color: "#9aa7c2" }, grid: { color: "rgba(255,255,255,.06)" } },
          y: { ticks: { color: "#9aa7c2" }, grid: { color: "rgba(255,255,255,.06)" } }
        }
      }
    });
    return;
  }
  /* Fallback canvas sederhana bila Chart.js CDN tidak termuat */
  var ctx = canvas.getContext && canvas.getContext("2d"), W = canvas.width, H = canvas.height;
  if (!ctx) return; /* canvas tidak tersedia: jangan error, fitur lain tetap jalan */
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#9aa7c2"; ctx.font = "14px system-ui";
  if (data.length < 2) {
    ctx.fillText(data.length ? "Satu data tercatat: " + data[0].kg + " kg. Catat lagi minggu depan untuk melihat tren."
                             : "Belum ada data berat. Catat berat pertamamu di atas.", 12, 32);
    return;
  }
  var vals = data.map(function (w) { return w.kg; }).concat([66, 72]);
  var min = Math.min.apply(null, vals) - 1, max = Math.max.apply(null, vals) + 1;
  function X(i) { return 36 + i * (W - 56) / (data.length - 1); }
  function Y(v) { return H - 30 - (v - min) / (max - min) * (H - 60); }
  ctx.strokeStyle = "rgba(52,211,153,.7)"; ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.moveTo(36, Y(72)); ctx.lineTo(W - 20, Y(72)); ctx.stroke();
  ctx.setLineDash([]); ctx.fillStyle = "#34d399"; ctx.fillText("72 kg", 2, Y(72) + 4);
  ctx.strokeStyle = "#8b5cf6"; ctx.lineWidth = 3; ctx.beginPath();
  data.forEach(function (w, i) { i ? ctx.lineTo(X(i), Y(w.kg)) : ctx.moveTo(X(i), Y(w.kg)); });
  ctx.stroke();
  ctx.fillStyle = "#38bdf8";
  data.forEach(function (w, i) {
    ctx.beginPath(); ctx.arc(X(i), Y(w.kg), 4.5, 0, 7); ctx.fill();
    ctx.fillStyle = "#eef2ff"; ctx.fillText(w.kg, X(i) - 10, Y(w.kg) - 10); ctx.fillStyle = "#38bdf8";
  });
}
function renderGym() {
  ensureToday();
  var data = sortedWeights();
  $("#weightList").innerHTML = data.length ? data.slice().reverse().map(function (w) {
    var d = new Date(w.date + "T00:00:00");
    return '<div class="rowline"><div class="grow"><div class="name">' +
      String(w.kg).replace(".", ",") + ' kg</div><div class="meta">' +
      DAYS_ID[d.getDay()] + ", " + d.getDate() + " " + MONTHS_ID[d.getMonth()] + " " + d.getFullYear() +
      '</div></div><button class="delbtn" data-weight-del="' + w.id + '" aria-label="Hapus catatan berat">🗑</button></div>';
  }).join("") : '<p class="muted small">Belum ada catatan berat.</p>';
  $$("[data-weight-del]").forEach(function (btn) {
    btn.onclick = function () {
      state.weightLog = state.weightLog.filter(function (w) { return w.id !== btn.getAttribute("data-weight-del"); });
      save(); renderAll();
    };
  });
  ["pagi", "siang", "malam", "eksfo"].forEach(function (key) {
    var box = $("#skin" + key.charAt(0).toUpperCase() + key.slice(1));
    if (!box) return;
    box.innerHTML = SKIN[key].map(function (item, i) {
      var id = key + ":" + i, on = !!state.day.skin[id];
      return '<label class="check ' + (on ? "done" : "") + '"><input type="checkbox" data-skin="' + id + '"' +
        (on ? " checked" : "") + '><span class="grow name">' + esc(item) + "</span></label>";
    }).join("");
  });
  var dow = new Date().getDay();
  $("#exfoHint").textContent = (dow === 0 || dow === 3)
    ? "Hari ini jadwal eksfoliasi ✨ (Rabu & Minggu)."
    : "Hari ini bukan jadwal eksfoliasi — berikutnya " + (dow < 3 ? "Rabu" : "Minggu") + ".";
  $$("[data-skin]").forEach(function (cb) {
    cb.onchange = function () {
      state.day.skin[cb.getAttribute("data-skin")] = cb.checked;
      save(); renderGym();
    };
  });
  drawWeightChart();
}
function initGym() {
  $("#weightDate").value = todayStr();
  $("#weightAdd").onclick = function () {
    var kg = num($("#weightKg").value), date = $("#weightDate").value || todayStr();
    if (kg < 30 || kg > 200) { toast("Berat tidak wajar", "Isi berat dalam kg, mis. 79,5.", "⚠️"); return; }
    state.weightLog = state.weightLog.filter(function (w) { return w.date !== date; });
    state.weightLog.push({ id: uid(), date: date, kg: Math.round(kg * 10) / 10 });
    $("#weightKg").value = "";
    save(); renderAll();
    toast("Berat tercatat ⚖️", kg + " kg pada " + date + ". Konsisten tiap minggu ya.", "🏋️");
  };
}

/* ---------- Gadget & UT: dropdown + banding (v17: HP 16 kandidat, laptop 13 maks Rp4,5jt MX/AMD) ----------
   Spek detail HANYA tampil setelah model dipilih dari dropdown.
   Harga second Jogja dari riset ulang 23–24 Des 2026 (sumber utama
   FB Marketplace DIY): kisaran listing + platform + tanggal cek.
   Kandidat HP budget maks Rp3jt, SEMUA wajib 5G + slot microSD +
   baterai >=5.000mAh (syarat pengguna); spek microSD/5G tiap model
   diverifikasi dari sumber spek. Model tanpa microSD (Poco F3/F4/
   F5/X6 Pro/X5 Pro, iQOO Z7, Redmi Note 12 Pro 5G, Realme 11 Pro,
   Infinix GT 20 Pro), 4G, dan di atas budget Jogja (Poco X6, A35,
   A54 normal, Reno 10 normal) dikeluarkan. Laptop budget ±Rp3,5jt
   tidak berubah. Harga listing berubah-ubah — cek ulang saat COD. */
var HP_MODELS = [
  { id: "infinix-gt-10-pro-5g", name: "Infinix GT 10 Pro 5G (bekas)", budget: "Budget maks Rp3 jt (bekas)",
    priceShort: "Rp2,10–3,00jt",
    upgrade: "Upgrade dari X3 NFC: Dimensity 8050 jauh lebih kencang + AMOLED 120Hz + 5G + microSD dedicated (turun: baterai 5.000 vs 5.160 mAh tipis, kamera tanpa OIS/ultrawide)",
    price: "Rp2,10–3,00jt · FB Marketplace Jogja/DIY · dicek 23 Des 2026 (8/256: Rp2,10jt dent pojok hp+dus+charger Sleman, Rp2,30jt fullset lecet nego Yogyakarta, Rp3,00jt hp+dus Bantul; unit Rp1,50jt LCD gantian + mati sendiri — abaikan)",
    trap: "Pastikan GT 10 Pro 5G, bukan GT 20 Pro (tanpa microSD, lebih mahal) / Note 40 series. Unit termurah ada yang LCD gantian — cek layar ori AMOLED, fingerprint, suhu saat game.",
    scores: { gaming: 9.5, baterai: 8, cas: 7, kamera: 7, microsd: 10 },
    specs: { "Layar": "6,67\" AMOLED 120Hz, Full HD+",
             "Chipset": "MediaTek Dimensity 8050 (6nm) — terkencang di daftar ini",
             "Jaringan": "5G ✅",
             "RAM / Storage": "8 GB / 256 GB UFS 3.1",
             "microSD": "✅ Ada — slot dedicated (terpisah dari SIM), maks 1TB",
             "Kamera": "108 MP (tanpa OIS) + 2 MP makro + 2 MP depth; depan 32 MP (tanpa ultrawide)",
             "Baterai": "5.000 mAh",
             "Cas": "45W wired PD3 (kompromi: bukan 67W)",
             "Lainnya": "Speaker stereo, NFC, jack 3,5mm, rilis 2023" },
    plus: ["Chipset gaming paling greget yang tetap punya microSD di budget ini", "MicroSD dedicated: dual SIM + microSD jalan bareng", "AMOLED 120Hz + stereo + NFC, harga fullset jauh di bawah budget"],
    minus: ["Cas 45W, kamera tanpa OIS & ultrawide", "Update software pendek (rilis 2023) — cek kondisi baterai unit"],
    cocok: "Gaming kencang nomor satu, tetap bisa pakai microSD + dual SIM." },
  { id: "realme-12-plus-5g", name: "Realme 12+ 5G (bekas)", budget: "Budget maks Rp3 jt (bekas)",
    priceShort: "Rp2,90–3,00jt fullset",
    upgrade: "Upgrade dari X3 NFC: Dimensity 7050 + AMOLED + kamera OIS + ultrawide + cas 67W + 5G + microSD (turun: baterai 5.000 vs 5.160 mAh tipis, microSD hybrid berbagi slot SIM)",
    price: "Rp2,90–3,00jt fullset · FB Marketplace Jogja/DIY · dicek 23 Des 2026 (8/256 fullset: Rp2,90jt Jakal, Rp2,975jt Sleman nominus, Rp3,00jt Sewon Bantul mulus nominus; hp+cas tanpa kotak Rp2,30jt)",
    trap: "Bedakan 12+ 5G vs 12 5G base (Dimensity 6100+, tanpa OIS) vs 12 Pro/Pro+ (tanpa microSD). Cek layar AMOLED ori & cas 67W bawaan ikut.",
    scores: { gaming: 8, baterai: 8, cas: 9, kamera: 9, microsd: 8 },
    specs: { "Layar": "6,67\" AMOLED 120Hz, Full HD+",
             "Chipset": "MediaTek Dimensity 7050 (6nm)",
             "Jaringan": "5G ✅",
             "RAM / Storage": "8 GB / 256 GB",
             "microSD": "✅ Ada — hybrid (berbagi slot SIM), maks 2TB",
             "Kamera": "50 MP Sony LYT-600 OIS + 8 MP ultrawide + 2 MP makro; depan 16 MP",
             "Baterai": "5.000 mAh",
             "Cas": "67W SUPERVOOC",
             "Lainnya": "NFC, speaker stereo, IP54" },
    plus: ["Paket paling seimbang: OIS + ultrawide + cas 67W + microSD + 5G", "Listing fullset nominus nyata pas di budget Jogja", "Performa naik nyata dari X3 NFC buat game harian"],
    minus: ["Harga mepet plafon Rp3jt untuk unit fullset", "MicroSD hybrid: pilih SIM kedua atau microSD"],
    cocok: "Semua aspek bagus sekaligus — gaming, kamera, cas — tanpa kompromi besar." },
  { id: "samsung-a34-5g", name: "Samsung Galaxy A34 5G (bekas)", budget: "Budget maks Rp3 jt (bekas)",
    priceShort: "Rp2,50–3,00jt",
    upgrade: "Upgrade dari X3 NFC: AMOLED + kamera OIS + IP67 + 5G + Dimensity 1080 + microSD (turun: cas 25W vs 33W, speaker mono, baterai 5.000 vs 5.160 mAh tipis)",
    price: "Rp2,50–3,00jt · FB Marketplace Jogja/DIY · dicek 23 Des 2026 (median DIY Rp2,80jt; 8/128 fullset garansi toko Rp2,499jt, 8/256 batangan Bantul Rp2,60jt nego, segel fullset Rp2,80jt; unit gantian LCD Rp2,20jt — abaikan)",
    trap: "Unit murah bisa gantian LCD + fingerprint off — cek layar ori AMOLED, shadow/burn-in, IMEI SEIN. Varian 8/128 vs 8/256 beda harga.",
    scores: { gaming: 8, baterai: 8, cas: 4.5, kamera: 8.5, microsd: 8 },
    specs: { "Layar": "6,6\" Super AMOLED 120Hz, Full HD+",
             "Chipset": "MediaTek Dimensity 1080 (6nm)",
             "Jaringan": "5G ✅",
             "RAM / Storage": "8 GB / 128–256 GB",
             "microSD": "✅ Ada — hybrid (berbagi slot SIM), maks 1TB",
             "Kamera": "48 MP OIS + 8 MP ultrawide + 5 MP makro; depan 13 MP",
             "Baterai": "5.000 mAh",
             "Cas": "25W (kompromi: lebih lambat dari X3 NFC)",
             "Lainnya": "IP67, NFC, update Samsung panjang, speaker mono" },
    plus: ["AMOLED + OIS + IP67 + update panjang, upgrade jelas dari X3 NFC", "Median Jogja Rp2,80jt — masuk budget dengan pilihan unit banyak"],
    minus: ["Cas 25W paling lambat di daftar bareng A25", "Speaker mono (X3 NFC stereo)"],
    cocok: "Samsung awet bertahun-tahun, kamera + ketahanan air, rela cas pelan." },
  { id: "poco-m7-pro-5g", name: "Poco M7 Pro 5G (bekas)", budget: "Budget maks Rp3 jt (bekas, mepet)",
    priceShort: "±Rp2,90jt batangan",
    upgrade: "Upgrade dari X3 NFC: AMOLED + kamera OIS + baterai 5.110mAh + cas 45W + 5G + microSD (turun: tanpa ultrawide, microSD hybrid)",
    price: "±Rp2,90jt batangan mepet · FB Marketplace Jogja/DIY · dicek 23 Des 2026 (8/256 batangan mulus segel Sleman Rp2,90jt; hp+dus tanpa charger Rp3,20jt, fullset Rp3,25–3,30jt — harus nego/batangan agar ≤Rp3jt)",
    trap: "Harga fullset di atas budget — jangan dipaksakan. Pastikan M7 Pro 5G (Dimensity 7025-Ultra), bukan M6 Pro 4G. Batangan = siapkan cas 45W sendiri.",
    scores: { gaming: 7.8, baterai: 8.2, cas: 7, kamera: 8.5, microsd: 8 },
    specs: { "Layar": "6,67\" AMOLED 120Hz, Full HD+",
             "Chipset": "MediaTek Dimensity 7025-Ultra (6nm)",
             "Jaringan": "5G ✅",
             "RAM / Storage": "8 GB / 256 GB",
             "microSD": "✅ Ada — hybrid (SIM atau microSD)",
             "Kamera": "50 MP Sony IMX882 OIS + 2 MP depth; depan 20 MP (tanpa ultrawide)",
             "Baterai": "5.110 mAh",
             "Cas": "45W turbo charging",
             "Lainnya": "NFC, speaker stereo, IP64" },
    plus: ["Kamera OIS sensor Sony + baterai sedikit di atas 5.000mAh", "Model lebih baru (2025) — umur baterai & update lebih panjang"],
    minus: ["Realistis ≤Rp3jt hanya batangan/nego keras", "Tanpa ultrawide, cas 45W bukan 67W"],
    cocok: "Kamera OIS + model muda, asal dapat unit batangan/nego yang sehat." },
  { id: "tecno-pova-6-pro-5g", name: "Tecno Pova 6 Pro 5G (bekas)", budget: "Budget maks Rp3 jt (bekas)",
    priceShort: "Rp2,75–2,90jt",
    upgrade: "Upgrade dari X3 NFC: baterai 6.000mAh + cas 70W + AMOLED + RAM 12GB + 5G + microSD dedicated (turun: chipset gaming kelas entry, kamera tanpa OIS/ultrawide)",
    price: "Rp2,75–2,90jt · FB Marketplace Jogja/DIY · dicek 23 Des 2026 (12/256: Rp2,75jt batangan Kulon Progo, Rp2,90jt hp+cas Berbah Sleman lecet pemakaian)",
    trap: "Jangan tertukar Pova 6 base (4G Helio G99) — wajib yang Pro 5G. Listing patokan batangan/hp+cas, cek cas 70W ikut atau tidak.",
    scores: { gaming: 6.5, baterai: 10, cas: 9.5, kamera: 7, microsd: 10 },
    specs: { "Layar": "6,78\" AMOLED 120Hz, Full HD+",
             "Chipset": "MediaTek Dimensity 6080 (6nm) — gaming kelas entry (kompromi)",
             "Jaringan": "5G ✅",
             "RAM / Storage": "12 GB / 256 GB",
             "microSD": "✅ Ada — slot dedicated (terpisah dari SIM)",
             "Kamera": "108 MP (tanpa OIS) + 2 MP; depan 32 MP (tanpa ultrawide)",
             "Baterai": "6.000 mAh — terbesar di daftar ini",
             "Cas": "70W — tercepat di daftar ini",
             "Lainnya": "NFC, IP53, speaker stereo" },
    plus: ["Baterai 6.000mAh + cas 70W + RAM 12GB + microSD dedicated", "Brand lokal Tecno, harga Jogja masuk budget"],
    minus: ["Dimensity 6080 gaming-nya paling entry bareng kelasnya — bukan buat game berat rata kanan", "Kamera tanpa OIS/ultrawide, unit patokan batangan"],
    cocok: "Baterai badak + cas kilat buat kerja/ngojek seharian, game secukupnya." },
  { id: "iqoo-z9x-5g", name: "iQOO Z9x 5G (bekas)", budget: "Budget maks Rp3 jt (bekas)",
    priceShort: "±Rp2,70jt fullset 8/128",
    upgrade: "Upgrade dari X3 NFC: Snapdragon 6 Gen 1 efisien + baterai 6.000mAh + cas 44W + 5G + microSD (layar tetap LCD 120Hz seperti X3 NFC, kamera tanpa OIS/ultrawide, storage 128GB)",
    price: "±Rp2,70jt fullset · FB Marketplace Jogja/DIY · dicek 23 Des 2026 (8/128 fullset like new Yogyakarta Rp2,70jt; varian 8/256 fullset Rp3,10–3,25jt di atas budget)",
    trap: "Ambil varian 8/128 agar masuk budget, microSD buat ekspansi. Bedakan Z9x vs Z9 (lebih mahal) vs Z7/Z7x (lebih tua). Cek IMEI aktif.",
    scores: { gaming: 7, baterai: 10, cas: 6.5, kamera: 6.5, microsd: 8 },
    specs: { "Layar": "6,72\" IPS LCD 120Hz, Full HD+ (bukan AMOLED)",
             "Chipset": "Qualcomm Snapdragon 6 Gen 1 (4nm) — efisien",
             "Jaringan": "5G ✅",
             "RAM / Storage": "8 GB / 128 GB (varian patokan di budget)",
             "microSD": "✅ Ada — hybrid (SIM atau microSD), maks 1TB",
             "Kamera": "50 MP (tanpa OIS) + 2 MP depth; depan 8 MP (tanpa ultrawide)",
             "Baterai": "6.000 mAh",
             "Cas": "44W FlashCharge",
             "Lainnya": "NFC, speaker stereo, IP64, jack 3,5mm" },
    plus: ["Baterai 6.000mAh + chipset 4nm irit, fullset like new di budget", "MicroSD maks 1TB menolong storage 128GB"],
    minus: ["Layar LCD, kamera paling sederhana di daftar", "8/256 di atas budget Jogja"],
    cocok: "Baterai awet + performa efisien buat harian/game ringan-menengah." },
  { id: "samsung-a25-5g", name: "Samsung Galaxy A25 5G (bekas)", budget: "Budget maks Rp3 jt (bekas)",
    priceShort: "Rp2,60–3,00jt",
    upgrade: "Upgrade dari X3 NFC: AMOLED 120Hz + kamera OIS + ultrawide + 5G + microSD (turun: cas 25W vs 33W, chipset gaming kelas entry, baterai 5.000 vs 5.160 mAh tipis)",
    price: "Rp2,60–3,00jt · FB Marketplace Jogja/DIY · dicek 23 Des 2026 (median DIY Rp3,00jt; 8/256 unit only Rp2,70jt, fullset lecet sedikit Rp3,00jt beberapa listing, 8/128 fullset Rp2,60jt)",
    trap: "Cek layar Super AMOLED ori (shadow), IMEI SEIN, dan cas: paket Samsung tidak termasuk adaptor — siapkan cas 25W. Varian 8/128 vs 8/256.",
    scores: { gaming: 6.8, baterai: 8, cas: 4.5, kamera: 8, microsd: 8 },
    specs: { "Layar": "6,5\" Super AMOLED 120Hz, Full HD+",
             "Chipset": "Samsung Exynos 1280 (5nm) — gaming kelas entry (kompromi)",
             "Jaringan": "5G ✅",
             "RAM / Storage": "8 GB / 128–256 GB",
             "microSD": "✅ Ada — hybrid (berbagi slot SIM), maks 1TB",
             "Kamera": "50 MP OIS + 8 MP ultrawide + 2 MP makro; depan 13 MP",
             "Baterai": "5.000 mAh",
             "Cas": "25W (kompromi: lebih lambat dari X3 NFC, adaptor beli terpisah)",
             "Lainnya": "NFC, speaker stereo, jack 3,5mm" },
    plus: ["Kamera OIS + ultrawide + AMOLED Samsung di plafon budget", "Listing fullset nyata Rp3,00jt di Jogja"],
    minus: ["Gaming + cas terlemah di daftar — kompromi dinyatakan", "Harga median persis plafon Rp3jt"],
    cocok: "Kamera + layar Samsung + microSD, gaming/cas bukan prioritas utama." },
  { id: "tecno-pova-7-5g", name: "Tecno Pova 7 5G (bekas)", budget: "Budget maks Rp3 jt (bekas, mepet)",
    priceShort: "±Rp3,00jt mepet · 🔋6.000mAh",
    badge: "🔋 Baterai badag 6.000mAh · cas 45W + wireless 30W",
    gamingNote: "FF rata kanan lancar; ML high–ultra kelas 90–120fps; emulator PS2 ringan–menengah (1–2× resolusi game ringan, game berat turunkan setting).",
    upgrade: "Upgrade dari X3 NFC: Dimensity 7300 Ultimate jauh lebih kencang + layar 144Hz + baterai 6.000mAh + cas 45W + 5G + microSD (turun: kamera tanpa OIS/ultrawide, layar tetap IPS bukan AMOLED)",
    price: "±Rp3,00jt mepet · FB Marketplace Jogja/DIY · dicek 23 Des 2026 (8/256 fullset mulus nominus Yogyakarta Rp3,00jt; 8/128 batangan Sleman/Jakal Rp2.999.999; 8/128 unit saja Rp3,05jt di atas budget/nego; unit retak Rp2,00jt — abaikan)",
    trap: "Bedakan Pova 7 5G vs Pova 7 4G (Helio G99, 7.000mAh) vs Pova 7 Pro/Ultra/Curve (lebih mahal, sebagian tanpa microSD). Sumber spek beda soal dedicated vs hybrid — cek tray fisik microSD saat COD. Harga mepet plafon, jangan dipaksakan di atas Rp3jt.",
    scores: { gaming: 8.5, baterai: 10, cas: 7, kamera: 6.5, microsd: 8 },
    specs: { "Layar": "6,78\" IPS LCD 144Hz, Full HD+ (bukan AMOLED)",
             "Chipset": "MediaTek Dimensity 7300 Ultimate (4nm) — gaming terkuat di trio baterai badag baru",
             "Jaringan": "5G ✅",
             "RAM / Storage": "8 GB / 128–256 GB UFS 2.2",
             "microSD": "✅ Ada — hybrid (berbagi slot SIM), maks 1TB (cek tray fisik saat COD)",
             "Kamera": "50 MP (tanpa OIS) + depth; depan 13 MP (tanpa ultrawide)",
             "Baterai": "6.000 mAh — baterai badag 🔋",
             "Cas": "45W wired + 30W wireless (kompromi: bukan 67W)",
             "Lainnya": "NFC, speaker stereo, IR blaster, rilis 2025" },
    plus: ["Baterai 6.000mAh + chipset gaming kencang + layar 144Hz + 5G + microSD", "Model muda (2025) — umur baterai & update lebih panjang", "Wireless charging 30W, fitur langka di kelas ini"],
    minus: ["Harga mepet plafon Rp3jt, cas 45W kalah dari Pova 6 Pro 70W", "Kamera tanpa OIS/ultrawide, layar IPS bukan AMOLED"],
    cocok: "Gaming kencang + baterai badag sekaligus, rela harga mepet & cas 45W." },
  { id: "iqoo-z7x-5g", name: "iQOO Z7x 5G (bekas)", budget: "Budget maks Rp3 jt (bekas)",
    priceShort: "Rp2,30–2,65jt · 🔋6.000mAh/80W",
    badge: "🔋⚡ Baterai+cas paling badag 6.000mAh / 80W",
    gamingNote: "FF lancar setting menengah–tinggi; ML high kelas 60–90fps; emulator PS2 ringan saja 1× resolusi — game PS2 berat akan patah-patah. Chipset setara/sedikit di atas X3 NFC, bukan lompatan gaming.",
    upgrade: "Upgrade dari X3 NFC: baterai 6.000mAh + cas 80W (vs 33W) + 5G + microSD (kompromi: chipset gaming kelas entry rilis 2023, kamera tanpa OIS/ultrawide, layar tetap LCD)",
    price: "Rp2,30–2,65jt · FB Marketplace Jogja/DIY · dicek 23 Des 2026 (8/256 unit only mulus nominus bergaransi Yogyakarta Rp2,30jt, unit only lain Rp2,45–2,50jt; 8/128 fullset nego Sleman Rp2,50jt; 8/128 hp aja Bantul Rp2,65jt)",
    trap: "Bedakan Z7x vs Z7 5G (tanpa microSD) vs Z9x (lebih baru). Banyak unit only — cas 80W bawaan wajib ikut atau siapkan cas 80W kompatibel, kalau tidak keunggulan cas-nya hilang.",
    scores: { gaming: 6.2, baterai: 10, cas: 10, kamera: 6.5, microsd: 8 },
    specs: { "Layar": "6,64\" IPS LCD 120Hz, Full HD+ (bukan AMOLED)",
             "Chipset": "Qualcomm Snapdragon 695 5G (6nm) — gaming kelas entry (kompromi)",
             "Jaringan": "5G ✅",
             "RAM / Storage": "8 GB / 128–256 GB UFS 2.2",
             "microSD": "✅ Ada — hybrid (berbagi slot SIM), maks 1TB",
             "Kamera": "50 MP (tanpa OIS) + 2 MP depth; depan 8 MP (tanpa ultrawide)",
             "Baterai": "6.000 mAh — baterai badag 🔋",
             "Cas": "80W FlashCharge — tercepat di seluruh daftar ini ⚡",
             "Lainnya": "Rilis 2023 — cek kesehatan baterai unit" },
    plus: ["Baterai 6.000mAh + cas 80W tercepat di daftar, harga jauh di bawah budget", "Listing DIY banyak pilihan unit mulus bergaransi"],
    minus: ["Chipset entry tua (2023), kamera sederhana tanpa OIS/ultrawide", "Banyak unit only — cas 80W harus dipastikan ikut"],
    cocok: "Baterai badag + cas kilat termurah buat kerja seharian, game secukupnya." },
  { id: "samsung-m34-5g", name: "Samsung Galaxy M34 5G (bekas)", budget: "Budget maks Rp3 jt (bekas)",
    priceShort: "±Rp2,65jt · 🔋6.000mAh",
    badge: "🔋 Baterai badag 6.000mAh · cas 25W (kompromi)",
    gamingNote: "FF/ML setting menengah–high kelas 60fps; emulator PS2 ringan 1× resolusi; Exynos 1280 bisa panas/throttling di sesi gaming panjang.",
    upgrade: "Upgrade dari X3 NFC: AMOLED 120Hz + kamera OIS + ultrawide + baterai 6.000mAh + 5G + microSD (turun: cas 25W vs 33W, chipset gaming kelas entry, storage patokan 128GB)",
    price: "±Rp2,65jt · FB Marketplace Jogja/DIY · dicek 23 Des 2026 (satu listing patokan: 8/128 resmi Indonesia unit + charger OEM dus nyusul, Rp2,65jt net Yogyakarta/Ringroad Dongkelan — listing tunggal, konfirmasi ketersediaan dulu)",
    trap: "Cek layar Super AMOLED ori (shadow/burn-in), IMEI SEIN, dan adaptor 25W (paket Samsung tanpa adaptor). Bedakan M34 vs A34 (baterai 5.000mAh) vs M35 (tidak ada listing Jogja).",
    scores: { gaming: 6.8, baterai: 10, cas: 4.5, kamera: 8.5, microsd: 8 },
    specs: { "Layar": "6,5\" Super AMOLED 120Hz, Full HD+",
             "Chipset": "Samsung Exynos 1280 (5nm) — gaming kelas entry (kompromi)",
             "Jaringan": "5G ✅",
             "RAM / Storage": "8 GB / 128 GB (varian patokan; ada 256GB)",
             "microSD": "✅ Ada — hybrid (berbagi slot SIM), maks 1TB",
             "Kamera": "50 MP OIS + 8 MP ultrawide + 2 MP makro; depan 13 MP",
             "Baterai": "6.000 mAh — baterai badag 🔋",
             "Cas": "25W (kompromi: lebih lambat dari X3 NFC, adaptor beli terpisah)",
             "Lainnya": "NFC, update Samsung panjang" },
    plus: ["Baterai 6.000mAh + kamera OIS + ultrawide + AMOLED — kamera terbaik di trio badag baru", "Harga patokan Rp2,65jt, di bawah plafon budget"],
    minus: ["Cas 25W paling lambat bareng A34/A25 — kompromi dinyatakan", "Listing Jogja tunggal + chipset gaming entry"],
    cocok: "Baterai badag + kamera bagus buat ngonten, rela cas pelan & gaming secukupnya." },
  { id: "oppo-reno-11f-5g", name: "Oppo Reno 11F 5G (bekas)", budget: "Budget maks Rp3 jt (bekas)",
    priceShort: "Rp2,60–2,975jt",
    gamingNote: "FF rata kanan lancar; ML high–ultra kelas 90–120fps; emulator PS2 ringan–menengah 1–2× resolusi game ringan.",
    upgrade: "Upgrade dari X3 NFC: Dimensity 7050 + AMOLED 120Hz + cas 67W + 5G + microSD (turun: baterai 5.000 vs 5.160 mAh tipis, kamera tanpa OIS, microSD hybrid)",
    price: "Rp2,60–2,975jt · FB Marketplace Jogja/DIY · dicek 24 Des 2026 (6 listing DIY valid, median ±Rp2,675jt; fullset Rp2,60jt & Rp2,95–2,975jt segar 20–23 Des, unit Jakal Rp2,65jt — paling aman dicari)",
    trap: "Bedakan Reno 11F 5G (ada microSD) vs Reno 11/11 Pro (tanpa microSD). Cas SUPERVOOC 67W ori wajib ikut, kalau tidak cas cepatnya hilang.",
    scores: { gaming: 7.8, baterai: 8, cas: 9, kamera: 7.5, microsd: 8 },
    specs: { "Layar": "6,7\" AMOLED 120Hz, Full HD+",
             "Chipset": "MediaTek Dimensity 7050 (6nm)",
             "Jaringan": "5G ✅",
             "RAM / Storage": "8 GB / 256 GB",
             "microSD": "✅ Ada — hybrid (berbagi slot SIM), maks 2TB",
             "Kamera": "64 MP (tanpa OIS) + 8 MP ultrawide + 2 MP makro; depan 32 MP",
             "Baterai": "5.000 mAh",
             "Cas": "67W SUPERVOOC",
             "Lainnya": "NFC, IP65" },
    plus: ["Listing Jogja banyak & segar, median jauh di bawah budget", "Cas 67W + AMOLED + ultrawide + kamera depan 32MP"],
    minus: ["Kamera tanpa OIS", "MicroSD hybrid: pilih SIM kedua atau microSD"],
    cocok: "Pilihan aman gampang dicari di Jogja: seimbang gaming, cas, kamera." },
  { id: "redmi-note-14-5g", name: "Redmi Note 14 5G (bekas)", budget: "Budget maks Rp3 jt (bekas, listing tunggal)",
    priceShort: "±Rp2,80jt ⚠️ tunggal",
    gamingNote: "FF rata kanan lancar; ML high–ultra; emulator PS2 ringan–menengah 1–2× game ringan.",
    upgrade: "Upgrade dari X3 NFC: AMOLED + kamera 108MP OIS + ultrawide + baterai 5.110mAh + cas 45W + 5G + microSD (turun: video maks 1080p, microSD hybrid)",
    price: "±Rp2,80jt ⚠️ listing tunggal · FB Marketplace Jogja/DIY · dicek 24 Des 2026 (8/256 mulus segel garansi toko Kulon Progo 15 Nov — satu-satunya listing DIY ≤Rp3jt, konfirmasi ketersediaan dulu; pembanding fullset Rp3,25jt Bantul di atas budget)",
    trap: "Listing tunggal ≤budget — jangan transfer duluan, konfirmasi unit masih ada. Bedakan Note 14 5G vs Note 14 4G (Helio G99) vs Note 14 Pro (lebih mahal).",
    scores: { gaming: 7.8, baterai: 8.2, cas: 7, kamera: 8.8, microsd: 8 },
    specs: { "Layar": "6,67\" AMOLED 120Hz, Full HD+",
             "Chipset": "MediaTek Dimensity 7025-Ultra (6nm)",
             "Jaringan": "5G ✅",
             "RAM / Storage": "8 GB / 256 GB",
             "microSD": "✅ Ada — hybrid (berbagi slot SIM), maks 1TB",
             "Kamera": "108 MP OIS + 8 MP ultrawide + 2 MP makro; depan 20 MP (video maks 1080p)",
             "Baterai": "5.110 mAh",
             "Cas": "45W turbo charging",
             "Lainnya": "NFC, IP64, speaker stereo" },
    plus: ["Kamera 108MP OIS + ultrawide terbaik di trio baru", "Chipset sama dengan Poco M7 Pro, harga patokan di bawah budget"],
    minus: ["⚠️ Listing tunggal ≤Rp3jt — risiko sudah laku", "Cas 45W, video maks 1080p"],
    cocok: "Kamera OIS + gaming seimbang, asal unit tunggalnya masih ada." },
  { id: "vivo-v30e-5g", name: "Vivo V30e 5G (bekas)", budget: "Budget maks Rp3 jt (bekas, listing tunggal)",
    priceShort: "±Rp2,95jt ⚠️ tunggal · 🔋5.500mAh",
    badge: "🔋 Baterai 5.500mAh · AMOLED lengkung",
    gamingNote: "FF lancar setting tinggi; ML high kelas 60–90fps; emulator PS2 ringan 1× resolusi.",
    upgrade: "Upgrade dari X3 NFC: AMOLED lengkung 120Hz + baterai 5.500mAh + cas 44W + 5G + microSD (kompromi: chipset gaming menengah, OIS tidak pasti — cek fisik)",
    price: "±Rp2,95jt ⚠️ listing tunggal · FB Marketplace Jogja/DIY · dicek 24 Des 2026 (8/256 fullset Pandak Bantul 20 Okt — listing tunggal ≤Rp3jt sudah ±2 bulan, konfirmasi ketersediaan; batangan lain Rp3,10jt di atas budget)",
    trap: "⚠️ OIS konflik sumber (GSMArena: India only) — skor dihitung tanpa OIS, cek fisik stabilisasi kamera saat COD. Listing tunggal tua, jangan transfer duluan.",
    scores: { gaming: 7, baterai: 9, cas: 7, kamera: 8, microsd: 8 },
    specs: { "Layar": "6,78\" AMOLED lengkung 120Hz, Full HD+",
             "Chipset": "Qualcomm Snapdragon 6 Gen 1 (4nm)",
             "Jaringan": "5G ✅",
             "RAM / Storage": "8 GB / 256 GB",
             "microSD": "✅ Ada — hybrid (berbagi slot SIM), maks 1TB",
             "Kamera": "50 MP Sony IMX882 (OIS ⚠️ cek fisik) + 8 MP ultrawide; depan 32 MP",
             "Baterai": "5.500 mAh",
             "Cas": "44W FlashCharge",
             "Lainnya": "NFC, IP64" },
    plus: ["Baterai 5.500mAh + AMOLED lengkung + kamera depan 32MP", "Fullset patokan masih di bawah plafon"],
    minus: ["⚠️ Listing tunggal ±2 bulan + OIS tidak pasti", "Gaming kelas menengah, cas 44W"],
    cocok: "Baterai awet + layar/kamera selfie bagus, asal unitnya masih ada & OIS terverifikasi." },
  { id: "samsung-galaxy-m54-5g", name: "Samsung Galaxy M54 5G (bekas)", budget: "Budget maks Rp3 jt (bekas)",
    priceShort: "Rp2,45–2,999jt · 📸108MP OIS",
    badge: "📸 108MP OIS + 🔋6.000mAh · cas 25W (kompromi) · skor 7,9",
    gamingNote: "FF rata kanan lancar; ML high kelas 60–90fps; emulator PS2 ringan–menengah 1× resolusi (Exynos 1380 bisa hangat di sesi panjang, turunkan setting game berat).",
    upgrade: "Upgrade dari X3 NFC: Exynos 1380 + Super AMOLED+ 120Hz + kamera 108MP OIS + ultrawide + selfie 32MP + baterai 6.000mAh + 5G + microSD (turun: cas 25W vs 33W — kompromi, fingerprint samping)",
    price: "Rp2,45–2,999jt · median ±Rp2,72jt (n=2 listing valid ≤budget) · FB Marketplace Jogja/DIY · dicek 24 Des 2026 (8/128 lengkap lecet Sleman Rp2,45jt; 8/256 fullset garansi toko 7 hari Yogyakarta Rp2,999jt; unit gantian LCD Rp2,80jt — abaikan)",
    trap: "Bedakan M54 vs M34 (Exynos 1280) vs M55. Cek layar AMOLED ori (shadow/gantian LCD beredar), IMEI SEIN, adaptor 25W terpisah (paket Samsung tanpa adaptor). Listing termurah berumur ±5 bulan — konfirmasi stok.",
    scores: { gaming: 7.5, baterai: 10, cas: 4.5, kamera: 8.8, microsd: 8 },
    specs: { "Layar": "6,7\" Super AMOLED+ 120Hz, Full HD+",
             "Chipset": "Samsung Exynos 1380 (5nm)",
             "Jaringan": "5G ✅",
             "RAM / Storage": "8 GB / 128–256 GB",
             "microSD": "✅ Ada — hybrid (berbagi slot SIM), maks 1TB",
             "Kamera": "108 MP OIS + 8 MP ultrawide + 2 MP makro; depan 32 MP, video 4K@30",
             "Baterai": "6.000 mAh 🔋",
             "Cas": "25W (kompromi: lebih lambat dari X3 NFC, adaptor terpisah)",
             "Lainnya": "NFC, speaker stereo, fingerprint samping" },
    plus: ["Satu-satunya di daftar: 108MP OIS + ultrawide + baterai 6.000mAh dalam satu bodi", "AMOLED+ 120Hz + selfie 32MP, median Jogja ±Rp2,72jt di bawah plafon"],
    minus: ["Cas 25W paling lambat — kompromi dinyatakan", "Listing valid ≤budget hanya 2, wajib cek layar ori/shadow"],
    cocok: "Kamera + baterai Samsung paling greget, rela cas pelan." },
  { id: "realme-15t-5g", name: "Realme 15T 5G (bekas)", budget: "Budget maks Rp3 jt (bekas)",
    priceShort: "Rp2,75–2,95jt · 🔋7.000mAh",
    badge: "🔋 Baterai 7.000mAh terbesar di daftar · cas 60W · skor 7,9",
    gamingNote: "FF lancar menengah–tinggi; ML high kelas 60fps; emulator PS2 ringan 1× resolusi. Dimensity 6400 Max kelas entry — bukan lompatan gaming dari X3 NFC, menangnya di baterai/cas/layar.",
    upgrade: "Upgrade dari X3 NFC: baterai 7.000mAh (vs 5.160) + cas 60W (vs 33W) + AMOLED + selfie 50MP + 5G + microSD + IP66/68/69 (kompromi: kamera belakang tanpa OIS/ultrawide, storage patokan 128GB, chipset entry)",
    price: "Rp2,75–2,95jt · median Rp2,75jt (n=9 listing DIY) · FB Marketplace Jogja/DIY · dicek 24 Des 2026 (8/128 hp+cas normal nominus Rp2,75jt beberapa listing Bantul; ex-display like new Rp2,95jt — listing melimpah, paling aman dicari di trio baru)",
    trap: "Bedakan 15T 5G (microSD ada) vs Realme 15 5G base (tanpa microSD, Rp3,1jt+) vs 14T. Adaptor bawaan wajib ikut agar cas 60W tercapai; unit ex-display cek battery health + garansi.",
    scores: { gaming: 6.9, baterai: 10, cas: 8.5, kamera: 6.8, microsd: 8 },
    specs: { "Layar": "6,57\" AMOLED 120Hz, Full HD+",
             "Chipset": "MediaTek Dimensity 6400 Max (6nm) — gaming kelas entry (kompromi)",
             "Jaringan": "5G ✅",
             "RAM / Storage": "8 GB / 128 GB (varian patokan; ada 256GB) UFS 2.2",
             "microSD": "✅ Ada — hybrid (berbagi slot SIM), maks 2TB",
             "Kamera": "50 MP (tanpa OIS/ultrawide) + 2 MP B&W; depan 50 MP",
             "Baterai": "7.000 mAh Si/C — terbesar di seluruh daftar 🔋",
             "Cas": "60W (adaptor bawaan wajib ikut) + bypass charging",
             "Lainnya": "IP66/68/69" },
    plus: ["Baterai 7.000mAh terbesar di daftar + cas 60W + IP rating", "Listing Jogja melimpah (n=9), median Rp2,75jt aman di bawah plafon"],
    minus: ["Chipset entry, kamera belakang tanpa OIS/ultrawide", "Storage patokan 128GB — microSD menolong"],
    cocok: "Baterai paling badag buat kerja seharian, game secukupnya." },
  { id: "oppo-a6-pro-5g", name: "Oppo A6 Pro 5G (bekas)", budget: "Budget maks Rp3 jt (bekas, listing tunggal ⚠️)",
    priceShort: "±Rp2,95jt ⚠️ tunggal · 🔋7.000mAh/80W",
    badge: "⚠️ LISTING TUNGGAL · 🔋⚡ 7.000mAh + 80W · skor 7,9",
    gamingNote: "FF/ML menengah–tinggi lancar; emulator PS2 ringan 1× resolusi. Ini HP baterai, bukan HP gaming — chipset entry setara Realme 15T.",
    upgrade: "Upgrade dari X3 NFC: baterai 7.000mAh + cas 80W (2,4× lipat) + AMOLED + IP69 + 5G + microSD (kompromi: chipset entry, kamera tanpa OIS/ultrawide, RAM listing perlu dibuktikan)",
    price: "±Rp2,95jt ⚠️ LISTING TUNGGAL ≤Rp3jt · FB Marketplace Jogja/DIY · dicek 24 Des 2026 (fullset lecet normal Yogyakarta 23 Des — satu-satunya ≤budget, risiko ketersediaan; pembanding 8/256 like new Rp3,65jt di atas budget)",
    trap: "⚠️ Penjual menulis 6/256GB padahal varian resmi Indonesia 8/256 — verifikasi RAM + chipset Dimensity 6300 + sinyal 5G saat COD, risiko tertukar A6 Pro 4G (Helio G100, bentuk sama). Cas SUPERVOOC 80W ori wajib ikut. Jangan transfer duluan.",
    scores: { gaming: 6.8, baterai: 10, cas: 10, kamera: 6.3, microsd: 8 },
    specs: { "Layar": "6,57\" AMOLED 120Hz, Full HD+",
             "Chipset": "MediaTek Dimensity 6300 (6nm) — gaming kelas entry (kompromi)",
             "Jaringan": "5G ✅ (wajib dibuktikan di unit listing tunggal)",
             "RAM / Storage": "8 GB / 256 GB resmi Indonesia (listing menulis 6/256 ⚠️ verifikasi) UFS 2.2",
             "microSD": "✅ Ada — hybrid (berbagi slot SIM)",
             "Kamera": "50 MP (tanpa OIS/ultrawide) + 2 MP mono; depan 16 MP",
             "Baterai": "7.000 mAh 🔋",
             "Cas": "80W SUPERVOOC ⚡",
             "Lainnya": "IP66/68/69, NFC" },
    plus: ["Combo 7.000mAh + cas 80W tidak ada tandingannya di daftar", "AMOLED + IP69, harga patokan di bawah plafon"],
    minus: ["⚠️ Listing tunggal + jebakan varian 6/256 vs resmi 8/256 / tertukar versi 4G", "Chipset entry, kamera tanpa OIS/ultrawide"],
    cocok: "Baterai+cas paling badag, asal unit tunggalnya terbukti varian 5G asli saat COD." }

];
var LAPTOP_MODELS = [
  { id: "thinkpad-x390", name: "Lenovo ThinkPad X390 (bekas)", budget: "Budget maks Rp4,5 jt (bekas)",
    priceShort: "Rp3,55–5,00jt",
    price: "Rp3,55–5,00jt · FB Marketplace Jogja/DIY · dicek 23 Des 2026 (median base 8/256 Rp3,65jt; unit target Rp3,55jt: Sleman bergaransi & Yogyakarta, nego wajar bisa masuk budget)",
    trap: "Varian layar HD vs FHD — wajib FHD. RAM soldered (8 GB tidak bisa upgrade; 16 GB ±Rp3,9–4,2jt lebih awet). X390 Yoga 2-in-1 tercampur hasil pencarian; klaim CPU gen 10 perlu verifikasi (X390 umumnya gen 8).",
    scores: { kuliah: 8, multitasking: 7, gpu: 5, portabilitas: 8.5 },
    specs: { "CPU": "Intel Core i5 gen 8 (mis. i5-8265U, 4 core/8 thread)",
             "GPU": "Intel UHD Graphics 620 (terintegrasi — gaming/editing ringan saja)",
             "RAM": "8–16 GB soldered — TIDAK bisa upgrade, pilih 16 GB bila selisih kecil",
             "Storage": "SSD NVMe 256 GB (unit patokan)",
             "Layar": "13,3\" Full HD (ada varian HD — wajib cek, pilih FHD)",
             "Bobot": "±1,29 kg — ringkas",
             "Port": "USB-C, 2× USB-A, HDMI, microSD (LAN via adapter)" },
    plus: ["Ringan & ringkas, enak masuk tas tiap hari", "Bodi bisnis kokoh, keyboard ThinkPad enak", "Dua listing DIY Rp3,55jt — nego bisa masuk budget"],
    minus: ["RAM soldered — salah pilih kapasitas tidak bisa ditambah", "Tidak ada port LAN bawaan", "Harga mepet: unit bagus bisa di atas budget"],
    cocok: "Mobilitas tinggi: kuliah UT dari mana saja, asal RAM-nya cukup." },
  { id: "thinkpad-l480", name: "Lenovo ThinkPad L480 (bekas)", budget: "Budget maks Rp4,5 jt (bekas)",
    priceShort: "±Rp3,50jt",
    price: "±Rp3,50jt · FB Marketplace Jogja/DIY · dicek 23 Des 2026 (Yogyakarta, mulus no minus — spek tidak dirinci di listing, wajib tanya CPU/RAM/SSD/layar; pembanding Rp3,70jt i5 gen 8 8/256, unit Rp2,70jt white spot + casing retak)",
    trap: "Jebakan utama: varian layar HD & CPU gen 7/i3-8130U (2 core). Wajib cek CPU persis i5 gen 8 + layar FHD sebelum deal.",
    scores: { kuliah: 8.5, multitasking: 7, gpu: 5, portabilitas: 5 },
    specs: { "CPU": "Intel Core i5-8250U/8350U gen 8 (4 core/8 thread) — verifikasi unit",
             "GPU": "Intel UHD Graphics 620 (terintegrasi — gaming/editing ringan saja)",
             "RAM": "2 slot SO-DIMM DDR4, maks 32 GB — bisa upgrade",
             "Storage": "SSD M.2 2280 NVMe (atau 2,5\") — target 256 GB",
             "Layar": "14\" HD/FHD IPS — pilih yang FHD eksplisit",
             "Bobot": "Mulai 1,68 kg",
             "Port": "2× USB-A, 2× USB-C (PD+DP), HDMI, RJ-45 LAN, microSD" },
    plus: ["Performa setara T480, RAM upgradeable 2 slot", "Port lengkap termasuk LAN", "Masuk budget di listing Jogja"],
    minus: ["Bodi plastik lebih tebal/berat", "Baterai internal 45Wh (T480 punya baterai eksternal)", "Spek listing patokan tidak dirinci — wajib tanya & cek"],
    cocok: "Awet & upgrade murah untuk kuliah UT, tidak masalah bodi tebal." },
  { id: "dell-latitude-7490", name: "Dell Latitude 7490 (bekas)", budget: "Budget maks Rp4,5 jt (bekas)",
    priceShort: "±Rp3,20jt",
    price: "±Rp3,20jt · FB Marketplace Jogja/DIY · dicek 23 Des 2026 (i5-8250U 8/512 layar 14\" FHD, baterai diklaim 7 jam; katalog toko RR Computer Jogja: i5 gen 8 8/256 Rp2,70jt grade B)",
    trap: "Unit i5-7300U gen 7 (2 core) dijual Rp3,10–3,30jt seharga gen 8 — cek CPU persis. RJ-45 via dongle di sebagian varian, cek unit.",
    scores: { kuliah: 8.5, multitasking: 7, gpu: 5, portabilitas: 6.5 },
    specs: { "CPU": "Intel Core i5-8250U/8350U gen 8 (4 core/8 thread)",
             "GPU": "Intel UHD Graphics 620 (terintegrasi — gaming/editing ringan saja)",
             "RAM": "2 slot SO-DIMM, maks 32 GB — bisa upgrade",
             "Storage": "SSD M.2 NVMe 512 GB (unit patokan)",
             "Layar": "14\" Full HD IPS",
             "Bobot": "1,41–1,56 kg",
             "Port": "USB-C Thunderbolt 3 (varian tertentu), HDMI, RJ-45 (via dongle di sebagian varian)" },
    plus: ["Masuk budget, RAM/SSD upgradeable", "Bodi magnesium premium", "SSD 512 GB di unit patokan, baterai diklaim 7 jam"],
    minus: ["CPU gen 8 — cukup, bukan kencang", "Baterai internal, cek health-nya"],
    cocok: "Upgrade-able + bodi premium untuk UT jangka panjang." },
  { id: "thinkpad-x395", name: "Lenovo ThinkPad X395 Ryzen 5 Pro (bekas)", budget: "Budget maks Rp4,5 jt (bekas)",
    priceShort: "Rp3,00–3,50jt ⚠️",
    price: "Rp3,00–3,50jt · FB Marketplace Jogja/DIY · dicek 23 Des 2026 (⚠️ listing Rp3,00jt jauh di bawah pasar Jogja lain Rp3,996–3,999jt — waspada harga umpan, wajib cek unit langsung; listing lain Rp3,50jt Gunungkidul)",
    trap: "Harga jauh di bawah pasar = waspada. Varian Ryzen 3 Pro & layar HD adalah jebakan — pastikan Ryzen 5 Pro 3500U + layar FHD IPS.",
    scores: { kuliah: 7.5, multitasking: 7.5, gpu: 7.5, portabilitas: 8.5 },
    specs: { "CPU": "AMD Ryzen 5 Pro 3500U (4 core/8 thread) + Radeon Vega 8",
             "GPU": "AMD Radeon Vega 8 (terintegrasi Ryzen — gaming ringan lebih kuat dari Intel UHD)",
             "RAM": "8/16 GB soldered — TIDAK bisa upgrade, utamakan 16 GB bila ada",
             "Storage": "SSD M.2 2280 256 GB (unit patokan)",
             "Layar": "13,3\" HD/FHD IPS — pilih FHD (unit patokan FHD IPS + fingerprint)",
             "Bobot": "1,28 kg (FHD non-touch) — paling portabel",
             "Port": "USB-C, HDMI (cek kelengkapan port unit)" },
    plus: ["Paling portabel, bodi bisnis kokoh", "Ryzen 5 Pro + Vega 8 setara Swift 3 3500U", "Masuk budget di listing Jogja"],
    minus: ["RAM soldered — 8 GB tidak bisa ditambah", "Layar 13,3\" lebih kecil", "Listing termurah jauh di bawah pasar — waspada"],
    cocok: "Mobilitas + grafis terintegrasi bagus, asal unit & harganya terbukti nyata saat COD." },
  { id: "thinkpad-x280", name: "Lenovo ThinkPad X280 (bekas)", budget: "Budget maks Rp4,5 jt (bekas)",
    priceShort: "±Rp3,40jt",
    price: "±Rp3,40jt · FB Marketplace Jogja/DIY · dicek 23 Des 2026 (Sleman, i5 gen 8 8/256, garansi toko 2 minggu)",
    trap: "Unit murah Rp2,10–2,20jt umumnya RAM 4 GB/SSD 128 GB — pastikan 8/256. RAM soldered & layar kecil 12,5\".",
    scores: { kuliah: 7.5, multitasking: 7, gpu: 5, portabilitas: 9.5 },
    specs: { "CPU": "Intel Core i5 gen 8 (4 core) — verifikasi tipe persis unit",
             "GPU": "Intel UHD Graphics 620 (terintegrasi — gaming/editing ringan saja)",
             "RAM": "8 GB soldered — TIDAK bisa upgrade (unit patokan)",
             "Storage": "SSD 256 GB (unit patokan)",
             "Layar": "12,5\" — resolusi tidak dirinci di laporan, cek FHD/HD di unit",
             "Bobot": "±1,16 kg kelasnya — sangat portabel",
             "Port": "Cek unit langsung (port tidak dirinci di laporan riset)" },
    plus: ["Sangat ringan & ringkas, garansi toko 2 minggu di listing patokan", "Masuk budget, listing segar di Sleman"],
    minus: ["RAM soldered, layar 12,5\" kecil buat multitasking", "Resolusi layar & port wajib diverifikasi di unit"],
    cocok: "Dibawa ke mana-mana tiap hari, tugas UT ringan–menengah." },
  { id: "thinkpad-l490", name: "Lenovo ThinkPad L490 FHD (bekas)", budget: "Budget maks Rp4,5 jt (bekas)",
    priceShort: "±Rp3,80jt mepet",
    price: "±Rp3,80jt mepet · FB Marketplace Jogja/DIY · dicek 23 Des 2026 (Yogyakarta, i5-8265U 8/256 layar 14\" FHD, garansi 1 bulan, baterai 2–3 jam; listing lain Rp3,90–3,95jt sebagian layar HD)",
    trap: "Banyak unit layar HD 1366×768 — ambil yang FHD eksplisit seperti listing patokan. Baterai 2–3 jam: hitung biaya ganti baterai.",
    scores: { kuliah: 8.5, multitasking: 7, gpu: 5, portabilitas: 5 },
    specs: { "CPU": "Intel Core i5-8265U gen 8 (4 core/8 thread)",
             "GPU": "Intel UHD Graphics 620 (terintegrasi — gaming/editing ringan saja)",
             "RAM": "2 slot DDR4 — bisa upgrade",
             "Storage": "SSD NVMe 256 GB (unit patokan)",
             "Layar": "14\" Full HD (unit patokan; banyak varian HD — wajib cek)",
             "Bobot": "±1,69 kg",
             "Port": "USB-C, HDMI, RJ-45 LAN" },
    plus: ["Layar 14\" FHD eksplisit + garansi 1 bulan di listing patokan", "RAM 2 slot, port lengkap"],
    minus: ["Harga mepet di atas budget (Rp3,80jt)", "Baterai unit patokan hanya 2–3 jam", "Berat ±1,69 kg"],
    cocok: "Layar 14\" FHD + upgrade-able, bila budget bisa melar sedikit." },
  { id: "thinkpad-x13-gen2-amd", name: "Lenovo ThinkPad X13 Gen 2 AMD (bekas)", budget: "Budget maks Rp4,5 jt (bekas)",
    priceShort: "Rp4,10–4,25jt · Ryzen+Vega",
    badge: "🎮 AMD Ryzen 5 PRO 5650U + Vega 7",
    price: "Rp4,10–4,25jt · FB Marketplace Jogja/DIY · dicek 24 Des 2026 (6 listing 2 toko repost, median Rp4,25jt, terbaru Sleman/Yogyakarta 23 Des)",
    trap: "RAM 8GB soldered — tidak bisa upgrade, ini kelemahan utamanya. Varian baterai 41 vs 54,7Wh tidak disebut listing, cek health & kapasitas. Bedakan versi AMD vs Intel.",
    scores: { kuliah: 9, multitasking: 9, gpu: 8, portabilitas: 9 },
    specs: { "CPU": "AMD Ryzen 5 PRO 5650U (6 core/12 thread) — terkencang di daftar laptop",
             "GPU": "AMD Radeon Vega 7 (terintegrasi Ryzen — gaming ringan/editing jauh di atas Intel UHD lama)",
             "RAM": "8 GB soldered — TIDAK bisa upgrade (kelemahan utama)",
             "Storage": "SSD NVMe 256 GB",
             "Layar": "13,3\" WUXGA 1920×1200 IPS (lebih tinggi dari FHD)",
             "Bobot": "±1,3 kg kelasnya — ringkas",
             "Port": "USB-C, HDMI, USB-A (cek unit)" },
    plus: ["CPU 6 core + Vega 7: performa & GPU terintegrasi terbaik di budget", "Layar WUXGA 16:10 enak buat dokumen/kuliah", "Median Jogja Rp4,25jt, listing segar"],
    minus: ["RAM 8GB soldered mentok — multitasking berat terbatas", "Baterai varian kecil 41Wh ada, wajib cek"],
    cocok: "Performa maksimal buat kuliah + gaming ringan/editing, rela RAM mentok 8GB." },
  { id: "thinkpad-l14-gen1-amd", name: "Lenovo ThinkPad L14 Gen 1 AMD (bekas)", budget: "Budget maks Rp4,5 jt (bekas)",
    priceShort: "±Rp3,70jt · Ryzen+Vega",
    badge: "🎮 AMD Ryzen 3 PRO 4450U + Vega 5 · RAM upgrade",
    price: "±Rp3,70jt · FB Marketplace Jogja/DIY · dicek 24 Des 2026 (6 listing 1 toko Edshopku Mlati repost, semua Rp3,70jt; sisa budget ±800rb bisa buat tambah RAM 8GB jadi 16GB dual-channel)",
    trap: "Ada varian layar HD TN — wajib verifikasi FHD IPS 1920×1080 di unit. Pastikan Ryzen 3 PRO 4450U (bukan 3150U dual-core).",
    scores: { kuliah: 8.5, multitasking: 8, gpu: 6.5, portabilitas: 5.5 },
    specs: { "CPU": "AMD Ryzen 3 PRO 4450U (4 core/8 thread)",
             "GPU": "AMD Radeon Vega 5 (terintegrasi Ryzen — gaming ringan ok, naik dengan RAM dual-channel)",
             "RAM": "8 GB, 2 slot maks 64 GB — bisa upgrade ke 16GB dual-channel",
             "Storage": "SSD NVMe 256 GB",
             "Layar": "14\" Full HD IPS (klaim listing; ada varian HD TN — wajib cek)",
             "Bobot": "±1,6 kg kelasnya",
             "Port": "USB-C, HDMI, RJ-45 LAN, USB-A" },
    plus: ["Value terbaik: Rp3,70jt + sisa budget buat RAM 16GB dual-channel", "RAM 2 slot maks 64GB, port lengkap termasuk LAN", "Vega 5 + dual-channel enak buat gaming ringan"],
    minus: ["Ryzen 3, bukan Ryzen 5 — CPU di bawah X13", "Layar wajib diverifikasi FHD IPS, bodi lebih berat"],
    cocok: "Upgrade-able & hemat: kuliah UT awet, RAM/GPU bisa digenjot murah." },
  { id: "hp-elitebook-745-g6", name: "HP EliteBook 745 G6 Ryzen (bekas)", budget: "Budget maks Rp4,5 jt (bekas, listing tunggal)",
    priceShort: "±Rp4,20jt ⚠️ tunggal · Vega 8",
    badge: "🎮 AMD Ryzen 5 PRO 3500U + Vega 8",
    price: "±Rp4,20jt ⚠️ listing tunggal · FB Marketplace Jogja/DIY · dicek 24 Des 2026 (1 listing Sleman 20 Nov — risiko sudah laku, konfirmasi dulu)",
    trap: "Listing tunggal sudah sebulan — konfirmasi ketersediaan, jangan transfer duluan. Penjual menulis RAM onboard, datasheet HP bilang 2 SODIMM — cek fisik slot RAM.",
    scores: { kuliah: 8.5, multitasking: 8, gpu: 7.5, portabilitas: 6.5 },
    specs: { "CPU": "AMD Ryzen 5 PRO 3500U (4 core/8 thread)",
             "GPU": "AMD Radeon Vega 8 (terintegrasi Ryzen — gaming ringan kuat di kelasnya)",
             "RAM": "8 GB, 2 slot maks 32 GB (cek fisik — penjual menulis onboard)",
             "Storage": "SSD NVMe 256 GB",
             "Layar": "14\" Full HD IPS",
             "Bobot": "±1,5 kg kelasnya",
             "Port": "USB-C, HDMI, RJ-45, USB-A" },
    plus: ["Vega 8 + RAM upgradeable + bodi EliteBook premium", "Layar 14\" FHD IPS, port lengkap"],
    minus: ["⚠️ Listing tunggal 20 Nov, risiko laku", "CPU Ryzen gen lama, kalah kencang dari X13 5650U"],
    cocok: "Seimbang GPU + upgrade RAM, asal unit tunggalnya masih ada." },
  { id: "acer-aspire5-a514-52g-mx250", name: "Acer Aspire 5 A514-52G MX250 (bekas)", budget: "Budget maks Rp4,5 jt (bekas, mepet)",
    priceShort: "Rp4,35–4,65jt · MX250 🎮",
    badge: "🎮 GPU diskrit NVIDIA GeForce MX250 2GB",
    price: "Rp4,35–4,65jt · FB Marketplace Jogja/DIY · dicek 24 Des 2026 (3 harga unik, median Rp4,50jt — ambil hanya unit Rp4,35jt Sleman 15 Des dan hanya bila MX250 terbukti varian 25W)",
    trap: "⚠️ MX250 ada varian 25W (1D13, bagus) vs 10W (1D52, lemah) — wajib cek GPU-Z saat COD, tolak yang 10W. Bedakan A514-52G (MX250) vs A514-52 tanpa GPU diskrit.",
    scores: { kuliah: 8.5, multitasking: 8, gpu: 8.5, portabilitas: 6 },
    specs: { "CPU": "Intel Core i5-10210U gen 10 (4 core/8 thread)",
             "GPU": "NVIDIA GeForce MX250 2GB diskrit ⚠️ cek watt di GPU-Z (1D13=25W / 1D52=10W lemah)",
             "RAM": "8 GB (4GB soldered + 1 slot, maks 12 GB)",
             "Storage": "SSD NVMe 256 GB",
             "Layar": "14\" Full HD IPS",
             "Bobot": "±1,5 kg kelasnya",
             "Port": "USB-C, HDMI, RJ-45, USB-A" },
    plus: ["Satu-satunya GPU diskrit MX250 yang lolos budget Jogja", "i5 gen 10 + layar FHD IPS, editing/gaming ringan terbantu CUDA"],
    minus: ["Harga mepet plafon, unit 4,35jt saja yang masuk", "RAM maks 12GB, MX250 10W wajib ditolak"],
    cocok: "GPU diskrit buat editing/gaming ringan, asal terbukti MX250 25W." },
  { id: "nec-versapro-vk540c", name: "NEC VersaPro VK540C Ryzen 5 (bekas)", budget: "Budget maks Rp4,5 jt (bekas)",
    priceShort: "Rp3,35–3,85jt · ±971g · skor 8,75",
    badge: "🎮 Ryzen 5 5500U + Vega 7 · ±971g · skor akhir 8,75",
    price: "Rp3,35–3,85jt · median Rp3,35jt (7 listing DIY) · FB Marketplace Jogja/DIY · dicek 24 Des 2026 (terbaru Sleman 23 Des Rp3,85jt garansi 14 hari; beberapa Rp3,35jt Agu–Sep — sisa budget cukup buat SSD 512GB)",
    trap: "Keyboard layout Jepang non-backlit — coba 10 menit. Baterai ±33Wh klaim 2–3 jam, RAM 8GB soldered tidak bisa upgrade. Klaim CPU konflik 5500U/5650U antar-listing — cek Task Manager. Merek NEC langka, sparepart/servis lokal terbatas.",
    scores: { kuliah: 8.6, multitasking: 8.6, gpu: 8.4, portabilitas: 9.6 },
    specs: { "CPU": "AMD Ryzen 5 5500U (6 core/12 thread) — verifikasi vs klaim 5650U di Task Manager",
             "GPU": "AMD Radeon Vega 7 (terintegrasi Ryzen — gaming ringan/editing kuat)",
             "RAM": "8 GB LPDDR4X soldered — TIDAK bisa upgrade",
             "Storage": "SSD NVMe 128 GB (sempit — sisa budget buat ganti 512GB)",
             "Layar": "13,3\" Full HD IPS",
             "Bobot": "±971 g — paling ringan di daftar",
             "Port": "USB-C, USB-A, HDMI, SDXC (cek unit)" },
    plus: ["Performa setara X13 Gen 2 dengan harga median Rp3,35jt + bobot di bawah 1 kg", "Sisa budget ±650rb–1,15jt cukup buat SSD 512GB", "7 listing DIY, ada yang segar 23 Des"],
    minus: ["Keyboard Jepang non-backlit, baterai ±33Wh cuma 2–3 jam", "RAM soldered 8GB, SSD 128GB sempit, sparepart langka"],
    cocok: "Paling greget per rupiah buat kuliah mobile, asal terima keyboard Jepang + sering colok cas." },
  { id: "acer-aspire5-a515-45", name: "Acer Aspire 5 A515-45 Ryzen 5 (bekas)", budget: "Budget maks Rp4,5 jt (bekas, pas batas ⚠️)",
    priceShort: "±Rp4,50jt pas batas ⚠️ · skor 8,33",
    badge: "🎮 Ryzen 5 5500U + Vega 7 · SSD 512GB · skor akhir 8,33",
    price: "±Rp4,50jt pas batas ⚠️ · FB Marketplace Jogja/DIY · dicek 24 Des 2026 (8+ listing semua Rp4,50jt Yogyakarta/Sleman Sep — kemungkinan repost toko, listing lama wajib konfirmasi stok dulu)",
    trap: "⚠️ Harga pas plafon + listing lama/repost — konfirmasi stok, nego agar ada ruang tambah RAM. RAM bawaan single-channel menahan Vega 7; panel 45% NTSC kusam untuk editing warna.",
    scores: { kuliah: 8.8, multitasking: 9.0, gpu: 8.3, portabilitas: 6.8 },
    specs: { "CPU": "AMD Ryzen 5 5500U (6 core/12 thread)",
             "GPU": "AMD Radeon Vega 7 (terintegrasi Ryzen — naik dengan RAM dual-channel)",
             "RAM": "8 GB DDR4 + slot kosong, maks 24 GB — bisa upgrade dual-channel",
             "Storage": "SSD NVMe 512 GB + bay 2,5\"",
             "Layar": "15,6\" Full HD IPS 45% NTSC",
             "Bobot": "±1,76–1,80 kg — paling berat di daftar",
             "Port": "USB-C, HDMI, RJ-45, USB-A (cek unit); baterai 48Wh, backlit + fingerprint" },
    plus: ["Layar 15,6\" + SSD 512GB + jalur upgrade RAM yang tidak dimiliki X13", "Ryzen 5 6-core + Vega 7 kencang buat multitasking"],
    minus: ["⚠️ Pas batas Rp4,50jt, listing lama/repost konfirmasi stok", "Berat 15,6\", RAM single-channel menahan Vega, panel 45% NTSC"],
    cocok: "Layar besar + SSD lega + upgrade RAM, rela berat dan harga mepet." },
  { id: "thinkpad-e14-gen4-amd", name: "Lenovo ThinkPad E14 Gen 4 AMD (bekas)", budget: "Budget maks Rp4,5 jt (bekas)",
    priceShort: "±Rp3,85jt · skor 8,31",
    badge: "🎮 Ryzen 3 5425U Zen 3 + Vega 7 · skor akhir 8,31",
    price: "±Rp3,85jt · FB Marketplace Jogja/DIY · dicek 24 Des 2026 (2 listing 1 toko Yogyakarta/Sleman Nov–Des, garansi toko 1 bulan)",
    trap: "Panel bisa TN 250 nits vs IPS 300 nits — cek sudut pandang unit. Klaim baterai ±2 jam jauh di bawah spek — cek battery report (wear). SSD 128GB, tapi slot M.2 kedua kosong.",
    scores: { kuliah: 8.7, multitasking: 8.2, gpu: 8.2, portabilitas: 8.0 },
    specs: { "CPU": "AMD Ryzen 3 5425U Zen 3 (4 core/8 thread)",
             "GPU": "AMD Radeon Vega 7 (terintegrasi Ryzen — di atas L14 Gen 1 Vega 5)",
             "RAM": "8 GB soldered + 1 slot SO-DIMM, maks 40 GB — bisa upgrade",
             "Storage": "SSD 128 GB, 2 slot M.2 (2242+2280) — upgrade gampang",
             "Layar": "14\" Full HD (TN/IPS — wajib cek unit)",
             "Bobot": "±1,59 kg",
             "Port": "USB-C PD+DP, HDMI, RJ-45, USB-A" },
    plus: ["ThinkPad termuda di budget: 2 slot SSD + slot RAM maks 40GB", "Vega 7 Zen 3, garansi toko 1 bulan di listing patokan"],
    minus: ["Jebakan panel TN vs IPS + klaim baterai 2 jam cek report", "CPU 4-core kalah multitasking dari 5500U/5650U, SSD 128GB"],
    cocok: "ThinkPad modern upgrade-able buat UT awet, asal panel IPS & baterai sehat." }

];
function gadgetModel(list, id) {
  return list.filter(function (m) { return m.id === id; })[0] || null;
}
function specRowsHTML(model) {
  return Object.keys(model.specs).map(function (k) {
    return "<tr><th>" + esc(k) + "</th><td>" + esc(model.specs[k]) + "</td></tr>";
  }).join("");
}
function gadgetDetailHTML(model, kindLabel) {
  if (!model) {
    return '<p class="gadget-placeholder">👆 Belum ada ' + kindLabel +
      " dipilih. Pilih model di dropdown untuk melihat spek detailnya.</p>";
  }
  return '<div class="gadget-detail"><h4>' + esc(model.name) + '</h4>' +
    '<span class="pill blue">' + esc(model.budget) + "</span>" +
    (model.badge ? ' <span class="pill">' + esc(model.badge) + "</span>" : "") +
    (model.upgrade ? '<p class="hint mt"><b>⬆️ ' + esc(model.upgrade) + "</b></p>" : "") +
    '<div class="tablewrap mt"><table class="spec-table">' + specRowsHTML(model) + "</table></div>" +
    '<p class="hint mt"><b>✅ Kelebihan:</b> ' + model.plus.map(esc).join(" · ") + "</p>" +
    '<p class="hint"><b>⚠️ Kekurangan:</b> ' + model.minus.map(esc).join(" · ") + "</p>" +
    (model.gamingNote ? '<p class="hint"><b>🎮 Gaming FF/ML/PS2:</b> ' + esc(model.gamingNote) + "</p>" : "") +
    '<p class="hint"><b>🎯 Cocok untuk:</b> ' + esc(model.cocok) + "</p>" +
    '<p class="gadget-price"><b>💰 Harga second Jogja:</b> ' + esc(model.price) + "</p>" +
    '<p class="hint" style="margin-bottom:0"><b>🪤 Jebakan varian:</b> ' + esc(model.trap) +
    "<br>Harga listing berubah-ubah — cek ulang saat COD di Jogja, jangan transfer duluan.</p></div>";
}
function gadgetCompareHTML(a, b, kindLabel) {
  if (!a && !b) {
    return '<p class="gadget-placeholder">👆 Belum ada ' + kindLabel +
      " dipilih. Pilih Kandidat A dan B untuk melihat spek berdampingan.</p>";
  }
  if (!a || !b) {
    var only = a || b;
    return gadgetDetailHTML(only, kindLabel) +
      '<p class="note mt">Pilih satu kandidat lagi untuk tabel banding + kesimpulan.</p>';
  }
  var keys = Object.keys(a.specs);
  Object.keys(b.specs).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
  var rows = keys.map(function (k) {
    return "<tr><th>" + esc(k) + "</th><td>" + esc(a.specs[k] || "—") + "</td><td>" +
      esc(b.specs[k] || "—") + "</td></tr>";
  }).join("");
  rows += "<tr><th>Kelebihan</th><td>" + a.plus.map(esc).join(" · ") + "</td><td>" +
    b.plus.map(esc).join(" · ") + "</td></tr>";
  rows += "<tr><th>Kekurangan</th><td>" + a.minus.map(esc).join(" · ") + "</td><td>" +
    b.minus.map(esc).join(" · ") + "</td></tr>";
  if (a.badge || b.badge) rows += "<tr><th>Label baterai/cas</th><td>" + esc(a.badge || "—") + "</td><td>" + esc(b.badge || "—") + "</td></tr>";
  if (a.gamingNote || b.gamingNote) rows += "<tr><th>Gaming FF/ML/PS2</th><td>" + esc(a.gamingNote || "—") + "</td><td>" + esc(b.gamingNote || "—") + "</td></tr>";
  rows += "<tr><th>Cocok untuk</th><td>" + esc(a.cocok) + "</td><td>" + esc(b.cocok) + "</td></tr>";
  rows += "<tr><th>Harga second Jogja</th><td>" + esc(a.price) + "</td><td>" + esc(b.price) + "</td></tr>";
  rows += "<tr><th>Jebakan varian</th><td>" + esc(a.trap) + "</td><td>" + esc(b.trap) + "</td></tr>";
  return (a.id === b.id
      ? '<p class="note mb">Kamu memilih model yang sama untuk A dan B — ganti salah satu biar perbandingannya terasa.</p>' : "") +
    '<div class="tablewrap"><table class="spec-table compare"><tr><th>Aspek</th><th>' +
    esc(a.name) + "</th><th>" + esc(b.name) + "</th></tr>" + rows + "</table></div>" +
    '<p class="hint mt" style="margin-bottom:0">Harga = kisaran listing FB Marketplace Jogja/DIY hasil riset 23–24 Des 2026 (motor: 28–29 Des 2026). Harga listing berubah-ubah — cek ulang &amp; COD langsung di Jogja sebelum deal.</p>';
}

/* Kesimpulan DINAMIS dari skor atribut terstruktur tiap model.
   Ganti pasangan A/B -> skor, pemenang per aspek, dan alasan berubah. */
/* ---------- Motor second manual kopling (v20) ----------
   Harga FB Marketplace DIY dicek 28 Des 2026, filter manual
   kopling + surat lengkap + maks Rp8jt. Listing STNK-only/zonk/
   placeholder/scam dikeluarkan. CB150R/Verza/GSX/W175 DIY surat
   lengkap di atas Rp8jt saat dicek -> tidak masuk katalog.
   Konsumsi BBM = estimasi pemakaian wajar, bukan janji. */
var MOTOR_MODELS = [
  { id: "yamaha-vixion-nvl", name: "Yamaha Vixion NVL 2013–2015 (bekas)", budget: "Budget maks Rp8 jt (bekas)",
    priceShort: "Rp6,45–7,95jt · median ±Rp7,68jt",
    price: "Rp6,45–7,95jt, median ±Rp7,68jt (n=4 DIY surat lengkap) · FB Marketplace Jogja/DIY · dicek 28 Des 2026 (2014 pajak on Rp7,50jt Sleman, 2014 pajak baru Rp7,85jt Yogyakarta, 2015 pajak baru Rp7,95jt Sleman, 2014 pajak off 4x Rp6,45jt Yogyakarta)",
    trap: "Unit termurah pajak off bertahun-tahun — hitung denda + balik nama sebelum deal. Bedakan NVL (2013-2015) vs Vixion old karbu-ish generasi awal vs All New Vixion 2017+ (lebih mahal). Cek deltabox karat, radiator, kipas, dan kopling selip.",
    scores: { irit: 9, performa: 8, perawatan: 9, harga: 8 },
    specs: { "Mesin": "150cc SOHC injeksi, manual kopling 5-speed, radiator",
             "Konsumsi BBM (estimasi)": "±45–50 km/L pemakaian wajar (estimasi)",
             "Tangki": "12 L", "Bobot": "±129 kg",
             "Surat/pajak (listing)": "STNK+BPKB lengkap; pajak on/baru di 3 dari 4 listing patokan",
             "Fitur": "Deltabox, monoshock, cakram depan-belakang, speedo digital" },
    plus: ["Paling irit + injeksi + sparepart Yamaha melimpah di Jogja", "Listing pajak hidup nyata di bawah Rp8jt, pilihan unit banyak"],
    minus: ["Umur 11-13 tahun: cek radiator, kopling, deltabox karat", "Posisi riding sporty, jok keras buat jarak jauh"],
    cocok: "Pilihan utama: manual kopling irit buat komuter kerja harian (Maxim tetap Scoopy karbu 2011)." },
  { id: "yamaha-vixion-old", name: "Yamaha Vixion Old 2009–2012 (bekas)", budget: "Budget maks Rp8 jt (bekas)",
    priceShort: "Rp3,50–7,50jt · median Rp6,00jt",
    price: "Rp3,50–7,50jt, median Rp6,00jt (n=5 DIY surat lengkap) · FB Marketplace Jogja/DIY · dicek 28 Des 2026 (2010 pajak on Rp7,50jt Bantul, 2012 pajak mati 2026 Rp7,00jt, 2012 pajak telat Rp6,00jt, 2009 mati pajak 2025 Rp5,00jt Sleman, 2009 Rp3,50jt Yogyakarta)",
    trap: "Harga murah sering pajak mati bertahun-tahun — total pajak+denda+balik nama bisa menghapus selisihnya. Umur 14-17 tahun: cek rangka/deltabox karat, radiator bocor, kelistrikan, dan mesin ngebul.",
    scores: { irit: 8.5, performa: 7.5, perawatan: 8.5, harga: 9.5 },
    specs: { "Mesin": "150cc SOHC injeksi generasi awal, manual kopling 5-speed, radiator",
             "Konsumsi BBM (estimasi)": "±40–45 km/L pemakaian wajar (estimasi)",
             "Tangki": "12 L", "Bobot": "±125 kg",
             "Surat/pajak (listing)": "STNK+BPKB lengkap; banyak pajak telat/mati — wajib hitung tunggakan",
             "Fitur": "Deltabox, monoshock, cakram depan (belakang tromol di generasi awal)" },
    plus: ["Termurah di katalog, sisa budget buat pajak/balik nama/servis", "Injeksi irit, sparepart masih gampang"],
    minus: ["Paling tua: risiko karat, radiator, kelistrikan, pajak mati", "Rem belakang tromol, tampang jadul"],
    cocok: "Budget ditekan semaksimal mungkin, siap beresin pajak & PR umur." },
  { id: "yamaha-vixion-2018", name: "Yamaha Vixion 2018 (bekas) ⚠️ listing tunggal", budget: "Budget maks Rp8 jt (bekas, waspada)",
    priceShort: "Rp8,00jt listing tunggal",
    price: "Rp8,00jt listing tunggal Sleman surat lengkap mesin standar · FB Marketplace Jogja/DIY · dicek 28 Des 2026 — pembanding Vixion 2018 lain di Yogyakarta Rp12,50jt, jadi harga ini jauh di bawah pasar",
    trap: "⚠️ Jauh di bawah pasar = wajib curiga: verifikasi STNK/BPKB asli, noka/nosin, pajak, riwayat kredit, dan kondisi mesin langsung. Jangan transfer duluan. Bila tidak terbukti bersih, abaikan dan ambil NVL.",
    scores: { irit: 9, performa: 8.5, perawatan: 8.5, harga: 6 },
    specs: { "Mesin": "150cc injeksi (generasi All New), manual kopling 5-speed",
             "Konsumsi BBM (estimasi)": "±45 km/L pemakaian wajar (estimasi)",
             "Tangki": "11 L", "Bobot": "±133 kg",
             "Surat/pajak (listing)": "Diklaim lengkap — status pajak tidak disebut, wajib verifikasi",
             "Fitur": "LED, speedo digital, monoshock, cakram depan-belakang" },
    plus: ["Tahun paling muda bila unitnya terbukti bersih", "Irit injeksi + fitur modern"],
    minus: ["Listing tunggal jauh di bawah pasar — risiko surat/kondisi", "Harga persis plafon, belum termasuk balik nama"],
    cocok: "Hanya bila verifikasi surat & unit lolos total saat COD." },
  { id: "honda-megapro-mono", name: "Honda MegaPro Mono 2012 (bekas)", budget: "Budget maks Rp8 jt (bekas)",
    priceShort: "Rp7,95–8,00jt · median ±Rp7,98jt",
    price: "Rp7,95–8,00jt, median ±Rp7,98jt (n=2 DIY surat lengkap) · FB Marketplace Jogja/DIY · dicek 28 Des 2026 (2012 surat lengkap pajak tertib Rp7,95jt Gunungkidul, 2012 AB Bantul komplit pajak hidup Rp8,00jt)",
    trap: "Karbu, bukan injeksi — konsumsi & starter pagi kalah dari Vixion. Cek tangki karat (penyakit MegaPro), monoshock bocor, dan rantai keteng bunyi. Unit BPKB-only/STNK hilang dikeluarkan dari patokan.",
    scores: { irit: 7.5, performa: 7.5, perawatan: 8.5, harga: 7.5 },
    specs: { "Mesin": "150cc SOHC karburator, manual kopling 5-speed, air-cooled",
             "Konsumsi BBM (estimasi)": "±38–42 km/L pemakaian wajar (estimasi)",
             "Tangki": "13,2 L", "Bobot": "±136 kg",
             "Surat/pajak (listing)": "STNK+BPKB lengkap, pajak hidup/tertib di kedua listing",
             "Fitur": "Monoshock Pro-Link, cakram depan-belakang, tangki besar" },
    plus: ["Honda bandel, sparepart murah, tangki 13,2L jarang isi bensin", "Pajak hidup di listing patokan"],
    minus: ["Karbu lebih boros dari Vixion injeksi, harga mepet plafon", "Tangki rawan karat, umur 14 tahun"],
    cocok: "Honda sederhana tangki besar, rela karbu demi ketangguhan." },
  { id: "yamaha-byson", name: "Yamaha Byson 2012–2013 (bekas)", budget: "Budget maks Rp8 jt (bekas)",
    priceShort: "Rp7,95–8,00jt · median Rp8,00jt",
    price: "Rp7,95–8,00jt, median Rp8,00jt (n=3 DIY surat lengkap) · FB Marketplace Jogja/DIY · dicek 28 Des 2026 (2013 AB Sleman komplit pajak off 1 bulan Rp7,95jt, 2012 BPKB/STNK/faktur Rp8,00jt Gunungkidul, 2012 AB Bantul pajak on Rp8,00jt; unit STNK-only/zonk Rp3,50–4,80jt dikeluarkan)",
    trap: "Banyak unit STNK-only/zonk murah — hanya ambil surat lengkap. Karbu + bodi besar: konsumsi paling boros di katalog, cek karbu vakum, tangki karat, dan shock belakang.",
    scores: { irit: 6.5, performa: 7, perawatan: 8, harga: 7.5 },
    specs: { "Mesin": "150cc SOHC karburator, manual kopling 5-speed, air-cooled",
             "Konsumsi BBM (estimasi)": "±33–38 km/L pemakaian wajar (estimasi) — terboros di katalog",
             "Tangki": "12 L", "Bobot": "±142 kg — terberat di katalog",
             "Surat/pajak (listing)": "STNK+BPKB (+faktur di satu listing); pajak on/off 1 bulan",
             "Fitur": "Bodi gambot, monoshock, cakram depan, ban lebar" },
    plus: ["Tampang gambot, stabil, sparepart Yamaha gampang", "Surat lengkap pajak relatif hidup di budget"],
    minus: ["Paling boros + berat — bertolak belakang dengan tujuan irit", "Karbu vakum rewel bila tidak terawat"],
    cocok: "Suka bodi besar/stabil, irit bukan prioritas nomor satu." },
  { id: "honda-megapro-primus", name: "Honda MegaPro Primus 2006 (bekas)", budget: "Budget maks Rp8 jt (bekas)",
    priceShort: "Rp7,50jt listing DIY",
    price: "Rp7,50jt (n=1 DIY surat lengkap pajak hidup, AB Gunungkidul, Bantul) · FB Marketplace Jogja/DIY · dicek 28 Des 2026 — pembanding Primus 2010 pajak on Yogyakarta Rp10,75jt di atas budget",
    trap: "Umur 20 tahun: cek rangka karat/keropos, tangki, kelistrikan, dan mesin ngebul. Listing tunggal di budget — ketersediaan tidak dijamin.",
    scores: { irit: 7, performa: 7.5, perawatan: 8, harga: 8 },
    specs: { "Mesin": "160cc SOHC karburator, manual kopling 5-speed, air-cooled",
             "Konsumsi BBM (estimasi)": "±35–40 km/L pemakaian wajar (estimasi)",
             "Tangki": "13,2 L", "Bobot": "±135 kg",
             "Surat/pajak (listing)": "STNK+BPKB komplit, pajak hidup (listing patokan)",
             "Fitur": "Double shock, cakram depan, mesin GL-series legendaris" },
    plus: ["Mesin 160cc torsi enak, sparepart GL-series melimpah & murah", "Pajak hidup di bawah budget"],
    minus: ["Paling tua (2006), karbu, risiko karat rangka/tangki", "Listing tunggal di budget DIY"],
    cocok: "Pecinta Honda klasik bandel, siap rawat motor umur 20 tahun." },
  { id: "yamaha-vixion-nva", name: "Yamaha Vixion NVA 2015–2016 (bekas) ⚠️ umumnya di atas budget", budget: "Umumnya di atas Rp8 jt di Jogja",
    priceShort: "Rp8,00–11,55jt · umumnya >Rp8jt",
    price: "Rp8,00–11,55jt DIY surat lengkap · FB Marketplace Jogja/DIY · dicek 28 Des 2026 (2015 surat komplit pajak mati Rp8,00jt nego Yogyakarta, 2015 AB Sleman tangan pertama Rp9,20jt, 2015 pajak tertib AB Kulon Progo ±Rp10,30jt, 2015 pajak hidup panjang Rp10,90jt, 2016 pajak tertib Rp11,55jt) — hanya unit pajak mati yang menyentuh plafon",
    trap: "NVA (2015-2016, lampu+undercowl beda dari NVL) umumnya di atas budget Jogja — jangan dipaksa; unit Rp8jt pajak mati, hitung tunggakan+balik nama. Cek deltabox, radiator, kopling seperti NVL.",
    scores: { irit: 9, performa: 8, perawatan: 9, harga: 5.5 },
    specs: { "Mesin": "150cc SOHC injeksi, manual kopling 5-speed, radiator",
             "Konsumsi BBM (estimasi)": "±45–50 km/L pemakaian wajar (estimasi)",
             "Tangki": "12 L", "Bobot": "±132 kg",
             "Surat/pajak (listing)": "STNK+BPKB lengkap; unit di plafon pajak mati, unit pajak hidup Rp9,20jt+",
             "Fitur": "Naked tegak, deltabox, monoshock, cakram depan-belakang" },
    plus: ["Naked tegak nyaman buat Maxim + boncengan, irit injeksi", "Lebih muda dari NVL bila budget naik"],
    minus: ["Umumnya di atas Rp8jt di Jogja saat dicek", "Unit plafon pajak mati"],
    cocok: "Vixion naked tegak paling nyaman buat komuter — asal dapat unit pajak mati yang totalnya tetap masuk, atau budget naik." },
  { id: "yamaha-r15-v2", name: "Yamaha R15 V2 2014–2015 (bekas) ⚠️ umumnya di atas budget", budget: "Umumnya di atas Rp8 jt di Jogja",
    priceShort: "Rp7,90–10,50jt · median ±Rp9,75jt",
    price: "Rp7,90–10,50jt, median ±Rp9,75jt (n=4 DIY) · FB Marketplace Jogja/DIY · dicek 28 Des 2026 (2014 Rp7,90jt Sleman kondisi sesuai foto, pajak hidup surat lengkap Rp9,50jt Yogyakarta, 2015 AB Kota Rp10,00jt Bantul, 2014 surat lengkap pajak off 1x Rp10,50jt Sleman)",
    trap: "Unit Rp7,90jt satu-satunya di budget — verifikasi surat/pajak/kondisi fairing & mesin total. Fairing sport: posisi nunduk, jok boncengan sempit/tinggi — posisi nunduk untuk komuter solo — boncengan bukan penentu karena motor ini khusus kerja, Maxim tetap Scoopy karbu 2011.",
    scores: { irit: 8.5, performa: 8.5, perawatan: 8, harga: 5 },
    specs: { "Mesin": "150cc SOHC injeksi, manual kopling 6-speed, radiator",
             "Konsumsi BBM (estimasi)": "±40–45 km/L pemakaian wajar (estimasi)",
             "Tangki": "12 L", "Bobot": "±136 kg",
             "Surat/pajak (listing)": "Surat lengkap di listing Rp9,50jt+; unit Rp7,90jt status surat tidak disebut",
             "Fitur": "Sport fairing nunduk, deltabox, monoshock, cakram depan-belakang" },
    plus: ["Tampang sport fairing, 6-speed, irit injeksi Yamaha", "Satu listing menyentuh budget"],
    minus: ["Umumnya di atas Rp8jt; nunduk + boncengan tidak nyaman buat Maxim", "Fairing pecah mahal, umur 11-12 tahun"],
    cocok: "Gaya sport fairing buat komuter solo kerja; Maxim tetap Scoopy 2011." },
  { id: "yamaha-r15-v3", name: "Yamaha R15 V3 2017–2020 (bekas) ⚠️ di atas budget", budget: "Di atas Rp8 jt di Jogja",
    priceShort: "Rp8,70–19,50jt · di atas budget",
    price: "Rp8,70–19,50jt DIY · FB Marketplace Jogja/DIY · dicek 28 Des 2026 (2018 Movistar SS lengkap pajak aktif Rp8,70jt Yogyakarta — terdekat ke budget, 2018 AB Bantul Rp15,50jt, 2020 tangan pertama Rp18,50jt Sleman, cash dealer Rp19,50jt) — TIDAK masuk Rp8jt saat dicek",
    trap: "Jangan dipaksa masuk budget: unit terdekat Rp8,70jt pun di atas plafon sebelum balik nama. VVA + USD, posisi sangat nunduk, jok boncengan kecil/tinggi — paling tidak nyaman buat Maxim penumpang.",
    scores: { irit: 8.5, performa: 9.5, perawatan: 8, harga: 3.5 },
    specs: { "Mesin": "155cc SOHC VVA injeksi, manual kopling 6-speed + assist/slipper",
             "Konsumsi BBM (estimasi)": "±40–45 km/L pemakaian wajar (estimasi)",
             "Tangki": "11 L", "Bobot": "±137 kg",
             "Surat/pajak (listing)": "SS lengkap pajak aktif di listing terdekat Rp8,70jt",
             "Fitur": "Sport fairing nunduk, USD, LED, speedo digital, VVA" },
    plus: ["Performa 155 VVA terkencang di daftar, fitur modern", "Irit untuk kelas sport"],
    minus: ["Di atas budget Jogja; nunduk ekstrem untuk komuter solo", "Fairing/USB parts mahal bila jatuh"],
    cocok: "Sport fairing modern — hanya bila budget naik di atas Rp8,70jt+balik nama." },
  { id: "honda-cbr150r-k45g", name: "Honda CBR150R K45G 2016–2019 (bekas) ⚠️ di atas budget", budget: "Di atas Rp8 jt di Jogja",
    priceShort: "Rp13,00–15,50jt · jauh di atas budget",
    price: "Rp13,00–15,50jt DIY surat komplit · FB Marketplace Jogja/DIY · dicek 28 Des 2026 (2017 Repsol Rp13,00jt Yogyakarta, 2018 pajak hidup Rp13,45jt Bantul, 2019 Rp15,50jt Yogyakarta; CBR lokal K45A 2015 pun Rp10,00jt) — TIDAK masuk Rp8jt",
    trap: "K45G (2016+, DOHC) jauh di atas budget Jogja — jangan tertukar CBR lokal K45A/CB150R. Posisi nunduk, boncengan sempit buat Maxim penumpang.",
    scores: { irit: 8, performa: 9, perawatan: 8.5, harga: 2.5 },
    specs: { "Mesin": "150cc DOHC injeksi, manual kopling 6-speed, radiator",
             "Konsumsi BBM (estimasi)": "±38–43 km/L pemakaian wajar (estimasi)",
             "Tangki": "12 L", "Bobot": "±135 kg",
             "Surat/pajak (listing)": "STNK+BPKB komplit, pajak hidup di listing patokan",
             "Fitur": "Sport fairing nunduk, LED, speedo digital, monoshock Pro-Link" },
    plus: ["DOHC Honda bandel, sparepart melimpah", "Tampang sport fairing gagah"],
    minus: ["Jauh di atas Rp8jt di Jogja; nunduk untuk komuter solo", "Fairing mahal bila pecah"],
    cocok: "Hanya bila budget naik jauh — bukan kandidat Rp8jt saat ini." },
  { id: "suzuki-gsx-r150", name: "Suzuki GSX-R150 2017–2018 (bekas) ⚠️ di atas budget", budget: "Di atas Rp8 jt di Jogja",
    priceShort: "Rp12,00–16,00jt · jauh di atas budget",
    price: "Rp12,00–16,00jt DIY surat lengkap · FB Marketplace Jogja/DIY · dicek 28 Des 2026 (2017 pajak off 2x Rp12,00jt Yogyakarta, 2017 keyless plat G Rp14,00jt, 2017 pajak off 2 tahun Rp15,50jt, 2018 pajak on plat AB Rp16,00jt) — TIDAK masuk Rp8jt",
    trap: "GSX-R150 jauh di atas budget Jogja. Posisi paling nunduk + jok boncengan paling sempit di daftar — paling nunduk untuk komuter solo. Sparepart Suzuki lebih jarang dari Yamaha/Honda.",
    scores: { irit: 8, performa: 9.5, perawatan: 7, harga: 2.5 },
    specs: { "Mesin": "150cc DOHC injeksi, manual kopling 6-speed, radiator",
             "Konsumsi BBM (estimasi)": "±38–43 km/L pemakaian wajar (estimasi)",
             "Tangki": "11 L", "Bobot": "±131 kg",
             "Surat/pajak (listing)": "STNK+BPKB lengkap; beberapa pajak off 2x",
             "Fitur": "Sport fairing nunduk, keyless, LED, speedo digital" },
    plus: ["Mesin DOHC terkencang di kelasnya, keyless", "Ringan untuk sport fairing"],
    minus: ["Jauh di atas Rp8jt; nunduk ekstrem untuk komuter solo", "Sparepart Suzuki lebih jarang"],
    cocok: "Performa sport murni — bukan kandidat budget saat ini." },
  { id: "kawasaki-ninja-250-sl", name: "Kawasaki Ninja 250 SL Mono 2014–2019 (bekas) ⚠️ jauh di atas budget", budget: "Jauh di atas Rp8 jt di Jogja",
    priceShort: "Rp13,30–23,00jt · termurah pajak mati",
    price: "Rp13,30–23,00jt DIY surat lengkap · FB Marketplace Jogja/DIY · dicek 29 Des 2026 (2014 SL Mono KM14rb STNK+BPKB komplit Rp13,30jt Bantul tapi pajak+STNK mati 2020 plat T Karawang, 2019 1-silinder BPKB+STNK Rp16,00jt Bantul, 2019 pajak+plat panjang Rp22,00jt Yogyakarta, 2019 SL pajak+BPKB hidup KM9.100 Rp23,00jt Sleman) — TIDAK masuk Rp8jt, termurah pun selisih +Rp5,30jt dari budget sebelum beresin pajak mati 6 tahun",
    trap: "SL Mono = 1 silinder (bukan 2 silinder seperti Ninja 250 FI/R25) — suara & karakter beda, sparepart lebih jarang. Unit termurah pajak mati sejak 2020: tunggakan+denda+balik nama plat luar bisa jutaan. Naikkan target ke ±Rp13,3jt = ETA mundur ±3 bulan dari surplus rencana+Maxim.",
    scores: { irit: 5.5, performa: 9, perawatan: 5.5, harga: 2 },
    specs: { "Mesin": "250cc 1 silinder DOHC injeksi, manual kopling 6-speed, radiator",
             "Konsumsi BBM (estimasi)": "±25–30 km/L (estimasi) — jauh lebih boros dari 150cc (±45 km/L)",
             "Tangki": "11 L", "Bobot": "±148 kg",
             "Surat/pajak (listing)": "STNK+BPKB komplit; unit termurah pajak mati 2020",
             "Fitur": "Sport fairing, banana arm di sebagian unit, cakram depan-belakang" },
    plus: ["250cc termurah di Jogja, torsi 1-silinder enak", "Tampang sport fairing Ninja"],
    minus: ["Jauh di atas Rp8jt; boros ±2x Vixion, ban/rantai/oli 250cc mahal", "1 silinder, sparepart SL jarang"],
    cocok: "Ninja termurah — hanya bila target naik ke Rp13jt+ dan pajak mati dibereskan." },
  { id: "yamaha-r25", name: "Yamaha R25 2014–2016 (bekas) ⚠️ jauh di atas budget", budget: "Jauh di atas Rp8 jt di Jogja",
    priceShort: "Rp17,00–33,50jt · median ±Rp27,75jt",
    price: "Rp17,00–33,50jt, median ±Rp27,75jt (n=8 DIY) · FB Marketplace Jogja/DIY · dicek 29 Des 2026 (2014 plat Depok Rp17,00jt Sleman — harga nego, pajak baru hanya bila tidak nego; 2016 surat lengkap ODO11rb Rp22,90jt Bantul, 2015 fullpaper plat Jogja pajak off sebulan Rp24,00jt Bantul, 2016 plat AB pajak hidup Rp26,50jt Sleman, 2014–2015 Movistar Rp29,00–33,50jt) — TIDAK masuk Rp8jt, termurah selisih +Rp9,00jt dari budget",
    trap: "Jangan dipaksa: R25 realistis Jogja mulai ±Rp17jt (plat luar, pajak perlu dicek) dan plat AB pajak hidup ±Rp26,5jt. Naikkan target ke Rp17jt = ETA mundur ±5 bulan. Cek regulator/kelistrikan (penyakit R25 awal), radiator, dan fairing.",
    scores: { irit: 4.5, performa: 10, perawatan: 6, harga: 1.5 },
    specs: { "Mesin": "250cc 2 silinder DOHC injeksi, manual kopling 6-speed, radiator",
             "Konsumsi BBM (estimasi)": "±22–27 km/L (estimasi) — boros, butuh Pertamax",
             "Tangki": "14,3 L", "Bobot": "±166 kg",
             "Surat/pajak (listing)": "Surat lengkap; unit termurah plat Depok, pajak kondisional",
             "Fitur": "Sport fairing, deltabox, monoshock, cakram depan-belakang" },
    plus: ["2 silinder 250cc suara merdu, performa jauh di atas 150cc", "Sparepart Yamaha lebih gampang dari Kawasaki"],
    minus: ["Jauh di atas Rp8jt; boros + perawatan 250cc mahal (ban, rantai, oli 2,1L)", "Berat 166kg, nunduk untuk komuter"],
    cocok: "Impian 250cc 2-silinder — realistis hanya bila target naik ke Rp17jt+." },
  { id: "kawasaki-ninja-250-karbu", name: "Kawasaki Ninja 250 Karbu 2009–2012 (bekas) ⚠️ jauh di atas budget", budget: "Jauh di atas Rp8 jt di Jogja",
    priceShort: "Rp17,80–26,00jt · di atas budget",
    price: "Rp17,80–26,00jt DIY · FB Marketplace Jogja/DIY · dicek 29 Des 2026 (2012 SE plat AB Sleman pajak on KM30rb Rp17,80jt, 2012 SE Sedayu Bantul mesin segel Rp18,00jt nego, 2010 SE surat lengkap pajak hidup Rp18,00jt Yogyakarta, 2009 pajak aktif plat Wonosobo Rp26,00jt Bantul) — TIDAK masuk Rp8jt, termurah selisih +Rp9,80jt",
    trap: "Karbu 2 silinder umur 14-17 tahun: karbu sinkronisasi, karet vakum, radiator, dan kelistrikan rawan; konsumsi paling boros. Naikkan target ke ±Rp17,8jt = ETA mundur ±5–6 bulan.",
    scores: { irit: 4, performa: 9.5, perawatan: 5, harga: 1.5 },
    specs: { "Mesin": "250cc 2 silinder DOHC karburator ganda, manual kopling 6-speed, radiator",
             "Konsumsi BBM (estimasi)": "±20–25 km/L (estimasi) — terboros, Pertamax",
             "Tangki": "18 L", "Bobot": "±172 kg — terberat",
             "Surat/pajak (listing)": "Surat lengkap, pajak hidup di listing patokan",
             "Fitur": "Sport fairing klasik, tangki 18L, cakram depan-belakang" },
    plus: ["2 silinder karbu suara khas, tangki besar", "Plat AB pajak hidup ada di Jogja"],
    minus: ["Jauh di atas Rp8jt; paling boros + tua + berat", "Perawatan karbu ganda & sparepart mahal"],
    cocok: "Ninja karbu legendaris — bukan kandidat budget Rp8jt." },
  { id: "kawasaki-ninja-250-fi", name: "Kawasaki Ninja 250 FI 2013–2017 (bekas) ⚠️ jauh di atas budget", budget: "Jauh di atas Rp8 jt di Jogja",
    priceShort: "Rp18,30–27,50jt · median ±Rp21jt",
    price: "Rp18,30–27,50jt DIY surat lengkap · FB Marketplace Jogja/DIY · dicek 29 Des 2026 (2013 plat Semarang Rp18,30–18,50jt Sleman/Yogyakarta, 2014/2015 pajak hidup faktur ada Rp20,00jt Yogyakarta, 2015 pajak plat baru Rp23,75jt Sleman, 2014 plat AB pajak panjang Rp25,00jt Sleman, 2017 AB Bantul KM16rb Rp27,50jt Kulon Progo) — TIDAK masuk Rp8jt, termurah selisih +Rp10,30jt",
    trap: "FI 2 silinder jauh di atas budget. Listing Rp11,11jt (2019 plat B) adalah harga placeholder — abaikan. Cek radiator, kipas, dan riwayat overheat. Target Rp18,3jt = ETA mundur ±6 bulan.",
    scores: { irit: 4.5, performa: 10, perawatan: 5.5, harga: 1 },
    specs: { "Mesin": "250cc 2 silinder DOHC injeksi, manual kopling 6-speed, radiator",
             "Konsumsi BBM (estimasi)": "±22–27 km/L (estimasi) — boros, Pertamax",
             "Tangki": "17 L", "Bobot": "±172 kg",
             "Surat/pajak (listing)": "Surat lengkap, pajak hidup di banyak listing",
             "Fitur": "Sport fairing, speedo digital, cakram depan-belakang" },
    plus: ["2 silinder injeksi modern, performa + suara terbaik", "Pilihan unit Jogja banyak"],
    minus: ["Jauh di atas Rp8jt; boros + perawatan mahal", "Berat, nunduk untuk komuter harian"],
    cocok: "Ninja FI impian — realistis hanya bila target naik ke Rp18jt+." }
];

var CONCLUSION_ASPECTS = {
  hp: [
    { key: "gaming", label: "🎮 Gaming", weight: 0.35, spec: "Chipset" },
    { key: "baterai", label: "🔋 Baterai", weight: 0.20, spec: "Baterai" },
    { key: "kamera", label: "📸 Kamera", weight: 0.20, spec: "Kamera" },
    { key: "cas", label: "⚡ Cas cepat", weight: 0.15, spec: "Cas" },
    { key: "microsd", label: "💾 microSD", weight: 0.10, spec: "microSD" }
  ],
  motor: [
    { key: "irit", label: "⛽ Irit BBM", weight: 0.35, spec: "Konsumsi BBM (estimasi)" },
    { key: "performa", label: "🏍️ Performa", weight: 0.25, spec: "Mesin" },
    { key: "perawatan", label: "🔧 Perawatan/sparepart", weight: 0.20, spec: "Fitur" },
    { key: "harga", label: "💰 Harga/kondisi", weight: 0.20, spec: "Surat/pajak (listing)" }
  ],
  laptop: [
    { key: "kuliah", label: "🎓 Kuliah UT", weight: 0.30, spec: "RAM" },
    { key: "multitasking", label: "🧠 Multitasking", weight: 0.25, spec: "CPU" },
    { key: "gpu", label: "🎮 GPU gaming/editing", weight: 0.25, spec: "GPU" },
    { key: "portabilitas", label: "🎒 Portabilitas", weight: 0.20, spec: "Bobot" }
  ]
};
function weightedScore(model, aspects) {
  return aspects.reduce(function (sum, a) {
    return sum + (Number(model.scores[a.key]) || 0) * a.weight;
  }, 0);
}
function fmtScore(n) { return (Math.round(n * 10) / 10).toString().replace(".", ","); }
function gadgetConclusionHTML(a, b, kind) {
  var head = "<h4>🏆 Kesimpulan</h4>";
  if (!a || !b) {
    return head + '<p class="gadget-placeholder">Kesimpulan muncul setelah Kandidat A dan B dipilih' +
      (a || b ? " — satu lagi ya." : ".") + "</p>";
  }
  if (a.id === b.id) {
    return head + '<p class="winner">Model yang sama 🤝</p>' +
      "<p class=\"hint\" style=\"margin:0\">Kandidat A dan B adalah <b>" + esc(a.name) +
      "</b> yang sama, jadi tidak ada yang lebih unggul. Ganti salah satu untuk kesimpulan yang berarti.</p>";
  }
  var aspects = CONCLUSION_ASPECTS[kind];
  var scoreA = weightedScore(a, aspects), scoreB = weightedScore(b, aspects);
  var diff = Math.abs(scoreA - scoreB);
  var winner = scoreA > scoreB ? a : b;
  var loser = winner === a ? b : a;
  var needLabel = kind === "hp"
    ? "gaming, baterai, kamera, cas cepat & microSD-mu"
    : kind === "motor"
      ? "irit BBM, performa, perawatan & harga/kondisi motor manual koplingmu"
      : "kuliah UT, multitasking, GPU & portabilitasmu";
  var lines = aspects.map(function (asp) {
    var va = Number(a.scores[asp.key]) || 0, vb = Number(b.scores[asp.key]) || 0;
    var verdict;
    if (va === vb) verdict = "seri (" + fmtScore(va) + " vs " + fmtScore(vb) + ")";
    else {
      var w = va > vb ? a : b;
      verdict = "<b>" + esc(w.name) + "</b> unggul (" + fmtScore(Math.max(va, vb)) +
        " vs " + fmtScore(Math.min(va, vb)) + ") — " + esc(w.specs[asp.spec] || "");
    }
    return "<li><b>" + asp.label + ":</b> " + verdict + "</li>";
  }).join("");
  var verdictText = diff < 0.3
    ? "Nyaris seimbang untuk " + needLabel + " — pilih berdasarkan aspek yang paling kamu prioritaskan di bawah, plus kondisi unit & harga COD Jogja."
    : "Untuk " + needLabel + ", <b>" + esc(winner.name) + "</b> lebih unggul dari " +
      esc(loser.name) + ". " + esc(winner.cocok);
  return head +
    '<p class="winner">' + (diff < 0.3 ? "⚖️ Seimbang: " + esc(a.name) + " vs " + esc(b.name)
                                     : "🏆 " + esc(winner.name)) + "</p>" +
    '<p class="hint" style="margin:0 0 6px">' + verdictText + "</p>" +
    "<ul>" + lines + "</ul>" +
    '<div class="score-line"><span>Skor akhir ' + esc(a.name) + "</span><b>" + fmtScore(scoreA) + "/10</b></div>" +
    '<div class="score-line"><span>Skor akhir ' + esc(b.name) + "</span><b>" + fmtScore(scoreB) + "/10</b></div>" +
    '<div class="score-line"><span>💰 ' + esc(a.name) + "</span><b>" + esc(a.priceShort) + "</b></div>" +
    '<div class="score-line"><span>💰 ' + esc(b.name) + "</span><b>" + esc(b.priceShort) + "</b></div>" +
    '<p class="hint mt" style="margin-bottom:0">Harga second Jogja dicek 23–24 Des 2026 untuk HP/laptop dan 28–29 Des 2026 untuk motor (FB Marketplace DIY) — listing berubah-ubah, cek ulang saat COD. Skor dari atribut spek terstruktur (bobot ' +
    aspects.map(function (x) { return x.label.replace(/^\S+ /, "") + " " + Math.round(x.weight * 100) + "%"; }).join(" · ") +
    "). Kondisi unit bekas tetap penentu akhir — pakai Checklist COD di bawah.</p>";
}
function fillGadgetSelect(sel, list, placeholder, value) {
  if (!sel) return;
  sel.innerHTML = '<option value="">' + esc(placeholder) + "</option>" + list.map(function (m) {
    return '<option value="' + m.id + '">' + esc(m.name + " — " + m.priceShort) + "</option>";
  }).join("");
  sel.value = gadgetModel(list, value) ? value : "";
}
function renderGadget() {
  renderDreamMotorCards();
  var eta = etaNow();
  $("#gadgetTargets").innerHTML = state.targets.map(function (t, i) {
    return targetRowHTML(t, eta[i]);
  }).join("");
  bindTargetInputs();
  var note = $("#waterfallNote");
  if (note) note.textContent = "Urutan waterfall: " +
    state.targets.map(function (t) { return t.label; }).join(" → ") +
    ". Satu-satu, tuntas, baru lanjut. 💪";
  if (!state.gadgetPick) state.gadgetPick = { hp: "", hpA: "", hpB: "", laptop: "", laptopA: "", laptopB: "", motorA: "", motorB: "" };
  var pick = state.gadgetPick;
  fillGadgetSelect($("#hpCompareA"), HP_MODELS, "— Pilih Kandidat A —", pick.hpA);
  fillGadgetSelect($("#hpCompareB"), HP_MODELS, "— Pilih Kandidat B —", pick.hpB);
  fillGadgetSelect($("#laptopCompareA"), LAPTOP_MODELS, "— Pilih Kandidat A —", pick.laptopA);
  fillGadgetSelect($("#laptopCompareB"), LAPTOP_MODELS, "— Pilih Kandidat B —", pick.laptopB);
  fillGadgetSelect($("#motorCompareA"), MOTOR_MODELS, "— Pilih Kandidat A —", pick.motorA);
  fillGadgetSelect($("#motorCompareB"), MOTOR_MODELS, "— Pilih Kandidat B —", pick.motorB);
  var baseEl = $("#currentPhoneNote"); if (baseEl) baseEl.textContent = "📱 HP kamu sekarang: " + (state.currentPhone || "Poco X3 NFC") + " (Snapdragon 732G · IPS 120Hz · 64MP · 5.160mAh 33W · NFC · stereo). Semua kandidat di bawah wajib 5G + slot microSD + baterai ≥5.000mAh dan dipilih sebagai upgrade nyata dari HP ini — aspek yang turun/kompromi ditandai di label ⬆️ tiap kandidat.";
  var hpA = gadgetModel(HP_MODELS, pick.hpA), hpB = gadgetModel(HP_MODELS, pick.hpB);
  var lapA = gadgetModel(LAPTOP_MODELS, pick.laptopA), lapB = gadgetModel(LAPTOP_MODELS, pick.laptopB);
  $("#hpCompare").innerHTML = gadgetCompareHTML(hpA, hpB, "HP");
  $("#hpConclusion").innerHTML = gadgetConclusionHTML(hpA, hpB, "hp");
  $("#laptopCompare").innerHTML = gadgetCompareHTML(lapA, lapB, "laptop");
  $("#laptopConclusion").innerHTML = gadgetConclusionHTML(lapA, lapB, "laptop");
  var motA = gadgetModel(MOTOR_MODELS, pick.motorA), motB = gadgetModel(MOTOR_MODELS, pick.motorB);
  var mc = $("#motorCompare"), mcon = $("#motorConclusion");
  if (mc) mc.innerHTML = gadgetCompareHTML(motA, motB, "motor");
  if (mcon) mcon.innerHTML = gadgetConclusionHTML(motA, motB, "motor");
  $("#codList").innerHTML = COD_ITEMS.map(function (item, i) {
    var on = !!state.cod[i];
    return '<label class="check ' + (on ? "done" : "") + '"><input type="checkbox" data-cod="' + i + '"' +
      (on ? " checked" : "") + '><span class="grow name">' + esc(item) + "</span></label>";
  }).join("");
  $$("[data-cod]").forEach(function (cb) {
    cb.onchange = function () {
      state.cod[cb.getAttribute("data-cod")] = cb.checked;
      save(); renderGadget();
    };
  });
}
function initGadget() {
  $("#codReset").onclick = function () { state.cod = {}; save(); renderGadget(); };
  [["#hpCompareA", "hpA"], ["#hpCompareB", "hpB"],
   ["#laptopCompareA", "laptopA"], ["#laptopCompareB", "laptopB"],
   ["#motorCompareA", "motorA"], ["#motorCompareB", "motorB"]
  ].forEach(function (pair) {
    var sel = $(pair[0]);
    if (!sel) return;
    sel.onchange = function () {
      if (!state.gadgetPick) state.gadgetPick = { hp: "", hpA: "", hpB: "", laptop: "", laptopA: "", laptopB: "", motorA: "", motorB: "" };
      state.gadgetPick[pair[1]] = sel.value;
      save(); renderGadget();
    };
  });
}

/* ---------- Pusat Pengingat ---------- */
function reminderNext(r, from) {
  var p = r.time.split(":"), base = new Date(from || new Date());
  for (var add = 0; add < 8; add++) {
    var d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + add,
                     Number(p[0]), Number(p[1]), 0, 0);
    if (d <= base) continue;
    if (r.days && r.days.indexOf(d.getDay()) < 0) continue;
    return d;
  }
  return null;
}
function nextReminder() {
  var best = null;
  REMINDERS.forEach(function (r) {
    if (!state.reminders[r.id]) return;
    var d = reminderNext(r);
    if (d && (!best || d < best.at)) best = { r: r, at: d };
  });
  return best;
}
function fmtCountdown(ms) {
  if (ms < 0) ms = 0;
  var s = Math.floor(ms / 1000);
  var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
  if (h >= 24) return Math.floor(h / 24) + " hari " + (h % 24) + " jam";
  return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0") + ":" + String(sec).padStart(2, "0");
}
function notifStatusText() {
  if (!("Notification" in window)) return "tidak didukung browser ini";
  return { granted: "diizinkan ✅", denied: "ditolak 🚫 (ubah di pengaturan browser)",
           default: "belum diminta" }[Notification.permission] || Notification.permission;
}
function renderReminders() {
  $("#reminderList").innerHTML = REMINDERS.map(function (r) {
    var on = !!state.reminders[r.id];
    var nxt = on ? reminderNext(r) : null;
    return '<div class="rowline" style="align-items:flex-start"><div style="font-size:1.5rem">' + r.icon + "</div>" +
      '<div class="grow"><div class="name">' + esc(r.name) + ' <span class="pill blue">' +
      r.time.replace(":", ".") + " WIB</span></div>" +
      '<div class="meta">' + esc(r.desc) + "</div>" +
      (nxt ? '<div class="meta">Berikutnya: ' + DAYS_ID[nxt.getDay()] + ", " + nxt.getDate() + " " +
        MONTHS_ID[nxt.getMonth()] + " · " + r.time.replace(":", ".") + "</div>" : "") +
      '</div><label class="switch"><input type="checkbox" data-reminder="' + r.id + '"' +
      (on ? " checked" : "") + ' aria-label="Aktifkan ' + esc(r.name) + '"><span class="track"></span></label></div>';
  }).join("");
  $$("[data-reminder]").forEach(function (cb) {
    cb.onchange = function () {
      state.reminders[cb.getAttribute("data-reminder")] = cb.checked;
      save(); renderReminders(); tickReminders();
    };
  });
  $("#notifStatus").textContent = notifStatusText();
  $("#bellDot").hidden = !(("Notification" in window) && Notification.permission === "granted");
}
function fireBrowserNotification(title, body) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  var opts = { body: body, icon: "icon.svg", badge: "icon.svg", tag: "lifeos-" + title, lang: "id" };
  if (navigator.serviceWorker && navigator.serviceWorker.ready) {
    navigator.serviceWorker.ready.then(function (reg) {
      if (reg.showNotification) reg.showNotification(title, opts);
      else new Notification(title, opts);
    }).catch(function () { try { new Notification(title, opts); } catch (e) {} });
  } else {
    try { new Notification(title, opts); } catch (e) {}
  }
}
function checkDueReminders(now) {
  var hhmm = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
  REMINDERS.forEach(function (r) {
    if (!state.reminders[r.id] || r.time !== hhmm) return;
    if (r.days && r.days.indexOf(now.getDay()) < 0) return;
    var stamp = todayStr(now) + " " + r.time;
    if (state.lastFired[r.id] === stamp) return; /* jangan dobel di menit yang sama */
    state.lastFired[r.id] = stamp;
    save();
    toast(r.icon + " " + r.name, r.body, r.icon);
    fireBrowserNotification(r.icon + " " + r.name + " — Life OS", r.body);
  });
}
function tickReminders() {
  var now = new Date();
  checkDueReminders(now);
  var nxt = nextReminder();
  var name = nxt ? nxt.r.icon + " " + nxt.r.name : "Semua pengingat nonaktif";
  var cd = nxt ? fmtCountdown(nxt.at - now) : "--:--:--";
  var when = nxt
    ? DAYS_ID[nxt.at.getDay()] + ", " + nxt.at.getDate() + " " + MONTHS_ID[nxt.at.getMonth()] +
      " " + nxt.at.getFullYear() + " pukul " + nxt.r.time.replace(":", ".")
    : "Aktifkan minimal satu jadwal di bawah.";
  $("#nextReminderName").textContent = name;
  $("#nextCountdown").textContent = cd;
  $("#nextReminderWhen").textContent = when;
  $("#dashNextReminder").textContent = nxt ? name + " — " + when : name;
  $("#dashCountdown").textContent = cd;
}
function initReminders() {
  $("#notifEnable").onclick = function () {
    if (!("Notification" in window)) {
      toast("Tidak didukung", "Browser ini tidak mendukung Notification API. Banner dalam aplikasi tetap bekerja.", "⚠️");
      return;
    }
    Notification.requestPermission().then(function (perm) {
      renderReminders(); renderDashboard();
      if (perm === "granted") {
        toast("Notifikasi aktif ✅", "Pengingat akan muncul saat jadwal tiba selagi web terbuka / terpasang sebagai PWA.", "🔔");
        fireBrowserNotification("🔔 Notifikasi Life OS aktif",
          "Skincare pagi 07.15, sunscreen 12.30, malam 21.00. Semangat glow-up!");
      } else {
        toast("Izin belum diberikan", "Banner dalam aplikasi tetap muncul. Kamu bisa mengizinkan lewat pengaturan browser.", "ℹ️");
      }
    });
  };
  $("#notifTest").onclick = function () {
    toast("🧪 Tes pengingat", "Begini tampilan banner dalam aplikasi saat jadwal tiba.", "⏰");
    if (("Notification" in window) && Notification.permission === "granted") {
      fireBrowserNotification("🧪 Tes Notifikasi Life OS", "Berhasil! Notifikasi browser bekerja.");
    } else {
      toast("Notifikasi browser belum aktif", "Tekan “Aktifkan Notifikasi Browser” dulu untuk tes versi browser-nya.", "ℹ️");
    }
  };
  setInterval(tickReminders, 1000);
  tickReminders();
}

/* ---------- Database D1 TANPA login (v9) ----------
   Buka situs langsung masuk aplikasi. Penyimpanan utama = satu
   state bersama (single-user) di Cloudflare D1 lewat /api/state,
   tanpa daftar/masuk. localStorage hanya cache offline + antrean
   sinkron di perangkat ini. Catatan jujur di UI: tanpa login,
   siapa pun yang punya link bisa mengubah data. */
var syncTimer = null;
var syncPending = false;
var syncInFlight = false;
var dbLoaded = false; /* true setelah state database berhasil dimuat/diunggah */
var lastSyncLabel = "";
function setSyncStatus(msg) {
  var el = $("#syncStatus");
  if (el) el.textContent = "Status sinkron: " + msg;
}
function setDatabaseUI() {
  var status = $("#accountStatus"), side = $("#sidebarAccount");
  if (status) status.innerHTML = "Tanpa login — data tersimpan di <b>database (Cloudflare D1)</b>" +
    (lastSyncLabel ? " — terakhir tersinkron " + esc(lastSyncLabel) + "." : ".") +
    " ⚠️ Siapa pun yang punya link situs ini bisa mengubah data, jadi jangan bagikan link-nya ke orang yang tidak kamu percaya.";
  if (side) side.innerHTML = "Data di database (D1), tanpa login.<br>© nadasaurus";
}
function stateForServer() {
  var copy = JSON.parse(JSON.stringify(state));
  delete copy.geminiKey; /* API key tidak pernah ke database */
  return copy;
}
function apiFetch(path, options) {
  options = options || {};
  options.headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
  return fetch(path, options).then(function (res) {
    return res.text().then(function (text) {
      var data = {};
      try { data = text ? JSON.parse(text) : {}; } catch (e) { data = {}; }
      if (!res.ok) {
        var err = new Error(data.error || ("Server menjawab " + res.status));
        err.status = res.status;
        throw err;
      }
      return data;
    });
  });
}
function scheduleSync() {
  syncPending = true;
  if (!dbLoaded) {
    /* Database belum termuat: jangan timpa isi database dengan
       cache lokal sebelum muatan pertama selesai. */
    setSyncStatus("menunggu data database termuat — perubahan diantrekan di perangkat ini.");
    return;
  }
  setSyncStatus("ada perubahan, menyinkronkan ke database…");
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(syncNow, 800); /* debounce */
}
function syncNow() {
  if (syncTimer) { clearTimeout(syncTimer); syncTimer = null; }
  if (!dbLoaded) { scheduleSync(); return Promise.resolve(false); }
  if (syncInFlight) { syncPending = true; return Promise.resolve(false); }
  syncInFlight = true;
  syncPending = false;
  setSyncStatus("menyimpan ke database…");
  return apiFetch("/api/state", {
    method: "PUT",
    body: JSON.stringify({ state: stateForServer() })
  }).then(function () {
    syncInFlight = false;
    var now = new Date();
    lastSyncLabel = "pukul " + String(now.getHours()).padStart(2, "0") + "." +
      String(now.getMinutes()).padStart(2, "0") + " WIB";
    setSyncStatus("tersimpan di database " + lastSyncLabel + " ✅");
    setDatabaseUI();
    if (syncPending) scheduleSync();
    return true;
  }).catch(function (err) {
    syncInFlight = false;
    syncPending = true; /* antrean: dicoba lagi saat online / sinkron manual */
    setSyncStatus("offline/gagal (" + err.message + ") — perubahan diantrekan di perangkat ini, otomatis dicoba lagi saat online.");
    return false;
  });
}
function applyServerState(serverState) {
  var localKey = state.geminiKey || "";
  var d = defaultState();
  var s = serverState && typeof serverState === "object" ? serverState : {};
  var catalogMigrated = applyCatalogV17(s); /* sebelum default diisi */
  var transportMigrated = applyTransportV18(s); /* sebelum default diisi */
  var crisisMigrated = applySalaryV19(s) || applyMotorPlanV20(s) || applyExpenseV27(s) ||
    applyApartmentV28(s) || applySavingV29(s) || applyCrisisV32(s);
  for (var k in d) if (s[k] === undefined) s[k] = d[k];
  delete s.bahan;
  if (!s.roadmap || typeof s.roadmap !== "object" || Array.isArray(s.roadmap)) s.roadmap = {};
  sanitizeRoadmapAmounts(s);
  sanitizeTransport(s); syncTransportRow(s);
  if (catalogMigrated || transportMigrated || crisisMigrated || applyHpBudgetV14(s) || applyLaptopBudgetV16(s)) syncPending = true; /* persist migrasi katalog/budget/transport ke D1 */
  s.geminiKey = localKey; /* key tetap lokal perangkat ini */
  state = s;
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {}
  ensureToday();
  renderAll();
}
function loadFromDatabase() {
  setSyncStatus("memuat data dari database…");
  return apiFetch("/api/state", { method: "GET" }).then(function (data) {
    dbLoaded = true;
    if (data.state) {
      applyServerState(data.state);
      lastSyncLabel = "baru saja dimuat dari database";
      setSyncStatus("data dimuat dari database ✅");
      setDatabaseUI();
      if (syncPending) scheduleSync();
    } else {
      /* Database masih kosong: unggah keadaan perangkat ini
         (termasuk keadaan 0) sebagai state awal bersama. */
      syncPending = true;
      return syncNow().then(function () {
        setSyncStatus("database masih kosong — keadaan awal sudah disimpan ke database ✅");
        setDatabaseUI();
      });
    }
  }).catch(function (err) {
    /* Database tidak terjangkau: aplikasi tetap langsung terbuka
       dari cache offline, perubahan diantrekan, dicoba lagi saat
       online. Tidak ada gerbang login. */
    syncPending = true;
    setSyncStatus("database tidak terjangkau (" + err.message + ") — menampilkan cache offline perangkat ini, perubahan diantrekan dan disinkronkan saat online lagi.");
    setDatabaseUI();
  });
}
function initDatabase() {
  window.__lifeosDbReady = true;
  setDatabaseUI();
  var btn = $("#syncNowBtn");
  if (btn) btn.onclick = function () {
    if (!dbLoaded) { loadFromDatabase(); return; }
    syncNow();
  };
  window.addEventListener("online", function () {
    if (!dbLoaded) loadFromDatabase();
    else if (syncPending) syncNow();
  });
  if (typeof fetch !== "function") {
    setSyncStatus("browser ini tidak mendukung fetch — database tidak bisa dijangkau, memakai cache perangkat ini.");
    return;
  }
  loadFromDatabase();
}

/* ---------- Export / Import / Reset ---------- */
function initData() {
  $("#exportBtn").onclick = function () {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "life-os-2027-backup-" + todayStr() + ".json";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    toast("Export selesai ⬇️", "File JSON cadangan sudah diunduh.", "🗄️");
  };
  $("#importBtn").onclick = function () { $("#importFile").click(); };
  $("#importFile").onchange = function () {
    var file = this.files && this.files[0];
    if (!file) return;
    file.text().then(function (text) {
      var data = JSON.parse(text);
      if (!data || typeof data !== "object" || !Array.isArray(data.targets))
        throw new Error("format tidak dikenal");
      var d = defaultState();
      applyCatalogV17(data); applyTransportV18(data); applySalaryV19(data);
      applyMotorPlanV20(data); applyExpenseV27(data); applyApartmentV28(data);
      applySavingV29(data); applyCrisisV32(data); /* sebelum default diisi */
      for (var k in d) if (data[k] === undefined) data[k] = d[k];
      delete data.bahan; /* backup lama: bahan kini daftar statis */
      if (!data.gadgetPick) data.gadgetPick = defaultState().gadgetPick;
      if (!data.roadmap || typeof data.roadmap !== "object" || Array.isArray(data.roadmap)) data.roadmap = {};
      sanitizeRoadmapAmounts(data);
      applyHpBudgetV14(data); applyLaptopBudgetV16(data);
      sanitizeTransport(data); syncTransportRow(data);
      state = data; ensureToday(); save(); renderAll(); /* save() = sinkron ke database */
      toast("Import berhasil ⬆️", "Data dari file cadangan sudah dimuat.", "🗄️");
    }).catch(function () {
      toast("Import gagal", "File bukan cadangan Life OS yang valid.", "⚠️");
    });
    this.value = "";
  };
  $("#resetBtn").onclick = function () {
    if (!confirm("Reset semua data ke 0? Transaksi, log makanan, berat, dan semua nominal akan dikosongkan — termasuk salinan di database. Export dulu bila perlu.")) return;
    state = defaultState(); save(); renderAll();
    toast("Sudah di-reset ↺", "Semua data kembali ke 0 (target & nominal rencana transport bensin Rp300.000/bln tetap). Isi nominalmu di tab Keuangan.", "🦕");
  };
}

/* ---------- PWA: service worker + install ---------- */
var deferredInstall = null;
function initPWA() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(function () { /* tetap jalan tanpa SW */ });
  }
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredInstall = e;
    $("#installBtn").hidden = false;
    $("#installBtn2").hidden = false;
  });
  function doInstall() {
    if (!deferredInstall) {
      toast("Pasang aplikasi", "Buka menu browser → “Add to Home screen / Pasang aplikasi”.", "📲");
      return;
    }
    deferredInstall.prompt();
    deferredInstall.userChoice.then(function () {
      deferredInstall = null;
      $("#installBtn").hidden = true;
      $("#installBtn2").hidden = true;
    });
  }
  $("#installBtn").onclick = doInstall;
  $("#installBtn2").onclick = doInstall;
}


/* ---------- Splash screen 3D ---------- */
function initSplash() {
  var el = $("#splash");
  if (!el) return;
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var done = false;
  function dismiss() {
    if (done) return; done = true;
    el.classList.add("splash-out");
    setTimeout(function () { if (el.parentNode) el.remove(); }, reduced ? 60 : 450);
  }
  el.addEventListener("pointerdown", dismiss);
  if (!reduced) {
    var scene = el.querySelector(".splash-scene");
    el.addEventListener("pointermove", function (e) {
      var x = e.clientX / window.innerWidth - 0.5;
      var y = e.clientY / window.innerHeight - 0.5;
      scene.style.transform = "rotateY(" + (x * 26) + "deg) rotateX(" + (-y * 22) + "deg)";
      el.style.setProperty("--sx", (50 + x * 36) + "%");
      el.style.setProperty("--sy", (42 + y * 30) + "%");
    });
  }
  setTimeout(dismiss, reduced ? 350 : 1500);
}

/* ---------- Render semua & mulai ---------- */
function renderAll() {
  /* Tiap render diisolasi: error satu fitur tidak memblokir sisanya
     (dan tidak pernah membuat splash stuck — splash dipasang duluan). */
  [renderDashboard, renderRoadmap, renderFinance, renderDiet,
   renderGym, renderGadget, renderReminders, tickReminders]
    .forEach(function (fn) { try { fn(); } catch (e) { if (window.console) console.error(e); } });
}
(function init() {
  initSplash(); /* splash dulu: error di bawah tidak boleh membuatnya stuck */
  var now = new Date();
  $("#todayLabel").textContent = DAYS_ID[now.getDay()] + ", " + now.getDate() + " " +
    MONTHS_ID[now.getMonth()] + " " + now.getFullYear();
  [initFinance, initDiet, initGym, initGadget, initReminders, initData, initPWA, renderAll, initDatabase]
    .forEach(function (fn) { try { fn(); } catch (e) { if (window.console) console.error(e); } });
  /* Tilt 3D halus pada kartu (desktop, pointer presisi saja) */
  if (window.matchMedia && matchMedia("(hover:hover) and (pointer:fine)").matches) {
    document.addEventListener("mousemove", function (e) {
      var card = e.target.closest && e.target.closest(".card");
      $$(".card").forEach(function (c) { if (c !== card) c.style.transform = ""; });
      if (!card) return;
      var r = card.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = "perspective(900px) rotateY(" + (x * 4) + "deg) rotateX(" + (-y * 4) + "deg) translateY(-2px)";
    });
  }
})();
