# 2027 Glow-Up & Life OS 🦕

Aplikasi web mandiri (SPA satu file) untuk misi glow-up 2027: keuangan,
diet & AI food scan, gym & skincare, target gadget, dan persiapan kuliah UT.
Bahasa Indonesia, mobile-first, tema dark glassmorphism obsidian.

© nadasaurus

## Cara menjalankan lokal

Tidak ada build step, tetapi aplikasi butuh backend
(`_worker.js` + database D1) untuk penyimpanan utama — **tanpa login**
(v10, pilihan pemilik): buka situs langsung masuk aplikasi. Jalankan
lokal dengan Wrangler Pages:

```bash
npx wrangler pages dev . --d1 DB=2027-glow-up-life-os-db
# lalu buka URL localhost yang ditampilkan
```

Server statis biasa (`python3 -m http.server`, `file://`) tetap membuka
aplikasi dari cache offline dengan status database tidak terjangkau;
perubahan diantrekan sampai backend terjangkau lagi.

## Deploy ke Cloudflare Pages (via GitHub)

1. Push folder ini ke repository GitHub (isi folder ini = root repo).
2. Di Cloudflare Dashboard → **Workers & Pages → Create → Pages →
   Connect to Git**, pilih repository tersebut.
3. Pengaturan build:
   - **Production branch:** `main`
   - **Build command:** kosongkan / *none* (tidak ada build)
   - **Build output directory:** `/` (root)
4. Deploy. Setiap push ke `main` akan ter-deploy otomatis.

Binding database D1 `DB` → `2027-glow-up-life-os-db` dideklarasikan di
`wrangler.jsonc` (database_id bukan secret) dan terpasang di deployment
config production + preview Pages project. Tidak ada secret di repo.

## Struktur file

| File | Isi |
| --- | --- |
| `index.html` + `style.css` + `app.js` | Aplikasi SPA (Chart.js via CDN opsional, ada fallback canvas) |
| `manifest.webmanifest` | Manifest PWA |
| `icon.svg` | Ikon aplikasi (SVG teks) |
| `sw.js` | Service worker: cache shell v15, network-first, `/api/*` tidak pernah di-cache |
| `_worker.js` | Pages Functions tanpa login: `/api/health`, `GET/PUT /api/state` (satu state bersama di D1) |
| `wrangler.jsonc` | Konfigurasi Pages + binding D1 `DB` |
| `migrations/0001_init.sql` | Skema D1 lama (akun, tidak lagi dipakai sejak v9) |
| `migrations/0002_single_state.sql` | Skema D1 (sejak v9): `single_state` (tanpa login) |
| `.gitignore` | Abaikan file OS/editor & file cadangan export |

## Fitur

- **Splash screen 3D modern** — orb berlapis dengan cincin orbit, chip kaca
  melayang, parallax mengikuti sentuhan/pointer, indikator loading, ketuk
  untuk lewati, menghormati `prefers-reduced-motion`.
- **Dashboard** — profil ringkas, kalori/protein/air hari ini, Misi Hari Ini,
  kartu ETA target, akses cepat Pusat Pengingat, export/import/reset data.
- **Semua data mulai dari 0** — saldo, pemasukan, pengeluaran, budget target,
  harga belanja, log transaksi/makanan/berat semuanya nol/kosong. Isi
  nominalmu sendiri di tab Keuangan; resep, database nutrisi, panduan
  latihan/skincare, dan jadwal pengingat tetap tersedia.
- **Keuangan** — semua nominal inline-editable, surplus & ETA terhitung
  ulang real-time. Setiap baris pemasukan/pengeluaran punya tombol
  **＋ Catat / − Catat**: satu tap mencatat transaksi sebesar nominal
  terbaru baris itu (berlabel nama baris) ke riwayat, saldo & ETA langsung
  berubah; nominal Rp0 tidak dicatat (input difokuskan), dobel-tap cepat
  tertahan jeda 900ms. Quick Transaction +/− tetap ada untuk nominal bebas,
  riwayat bisa dihapus.
- **ETA waterfall berurutan** — nama **dan** nominal semua target bisa
  diedit (termasuk target terakhir diganti tujuan lain; bisa tambah/hapus
  target, minimal satu). Label Dashboard/Gadget mengikuti nama hasil edit.
  Kekurangan kumulatif dibagi surplus dan dihitung mengalir dari tanggal
  hari ini. Saat data masih 0, statusnya "Menunggu data". Saldo awal hanya
  dihitung sekali — mengedit target tidak mengubah saldo.
- **Diet & AI Food Scan** — **Kebutuhan Bahan** (sebelum buku resep):
  daftar sederhana 16 bahan dengan jumlah per minggu dan total sebulan
  (4× mingguan), tampilan Minggu 1–4 / Sebulan — tanpa harga/edit;
  pengeluaran belanja dicatat manual di Keuangan (Quick Transaction /
  tombol − Catat baris Makan / belanja bahan).
  Checklist belanja mingguan per
  kategori (harga editable, total & progress terbeli), 8 resep dengan filter
  sarapan/siang/malam/camilan, Timbang & Catat (nutrisi proporsional per
  100 g, database bisa diedit), preset 1-klik berbasis gram, log makanan
  sinkron ke dashboard. AI scan: tombol **Kamera Langsung** membuka
  pratinjau kamera realtime di dalam aplikasi (`getUserMedia`, kamera
  belakang di HP, panduan bingkai makanan + display SF-400, ganti
  kamera depan/belakang, jepret langsung; kamera hanya menyala atas tap
  pengguna dan mati saat jepret/tutup/pindah tab; butuh HTTPS/localhost
  dan izin kamera — bila ditolak/tidak tersedia, fallback ke
  "Pilih dari Galeri / Foto via Kamera Bawaan"). Foto dari kedua jalur
  dikompres maks 800px, lalu — bila Gemini API Key diisi — dikirim ke
  `gemini-2.5-flash` untuk mengenali makanan & membaca gram timbangan
  SF-400; hasilnya bisa diedit sebelum dicatat. Tanpa key, jalur manual
  berfungsi penuh.
- **Gym & Skincare** — catatan berat mingguan + grafik (Chart.js bila CDN
  termuat, fallback canvas sederhana), program 2 fase, checklist skincare
  pagi/siang/malam/eksfoliasi Rabu & Minggu
  (Cetaphil/Facetology/Azarine/Elformula).
- **Target Gadget & Kuliah UT (harga second Jogja v15)** — per kategori
  ada 2 dropdown (Kandidat A & Kandidat B) untuk HP dan untuk laptop;
  spek detail + kelebihan/kekurangan/cocok-untuk + jebakan varian
  hanya tampil setelah memilih, tabel berdampingan, dan panel
  **Kesimpulan** di kanan (mobile: di bawah tabel) yang dinamis
  mengikuti pasangan terpilih — dihitung dari skor atribut
  terstruktur (HP: gaming 35% / baterai 20% / kamera 20% / cas cepat
  15% / microSD 10%; laptop: kuliah UT 40% / multitasking 35% /
  portabilitas 25%), bukan teks statis. Tiap kandidat menampilkan
  **harga second Jogja hasil riset ulang 23 Des 2026** (kisaran
  listing + platform FB Marketplace Jogja/DIY + tanggal cek +
  catatan fullset/batangan/nego/waspada); harga listing
  berubah-ubah, cek ulang saat COD. Kandidat HP budget **maks
  Rp3.000.000**, semua **wajib 5G + slot microSD + baterai
  ≥5.000mAh** (spek microSD/5G terverifikasi per model; brand lokal
  termasuk): Infinix GT 10 Pro 5G (Rp2,10–3,00jt, Dimensity 8050,
  microSD dedicated), Realme 12+ 5G (Rp2,90–3,00jt fullset, OIS,
  67W), Samsung Galaxy A34 5G (Rp2,50–3,00jt, median Rp2,80jt, cas
  25W kompromi), Poco M7 Pro 5G (±Rp2,90jt batangan, mepet), Tecno
  Pova 6 Pro 5G (Rp2,75–2,90jt, 6.000mAh 70W, chipset entry), iQOO
  Z9x 5G 8/128 (±Rp2,70jt fullset, 6.000mAh), Samsung Galaxy A25 5G
  (Rp2,60–3,00jt, OIS, cas 25W kompromi), plus **trio baterai badag
  baru v15** (semua 6.000mAh, berlabel 🔋 + catatan gaming
  FF/ML/emulator PS2): Tecno Pova 7 5G (±Rp3,00jt mepet, Dimensity
  7300 Ultimate, cas 45W), iQOO Z7x 5G (Rp2,30–2,65jt, cas 80W
  tercepat, Snapdragon 695 entry), Samsung Galaxy M34 5G
  (±Rp2,65jt listing tunggal, kamera OIS+ultrawide, cas 25W
  kompromi) — total 10 kandidat HP. Keluar: tanpa microSD
  (Poco F3/F4/F5/X6 Pro/X5 Pro, iQOO Z7, Redmi Note 12 Pro 5G/13 Pro
  5G, Realme 11 Pro, Infinix GT 20 Pro), 4G, dan di atas budget
  Jogja (Poco X6 Rp3,50–3,85jt, A35, A54 normal, Reno 10 normal).
  Target HP Rp3.000.000 sinkron Keuangan/Gadget/Roadmap (migrasi
  sekali jalan v14; data keuangan lain tetap 0). Laptop (budget
  ±Rp3,5 jt) tidak berubah: ThinkPad X390, L480, Dell Latitude 7490,
  ThinkPad X395 Ryzen 5 Pro, X280, L490 FHD. Checklist COD +
  cek tray microSD/sinyal 5G/IMEI/LCD bekas (HP) dan layar
  FHD/CPU/baterai (laptop); budget target editable sinkron ETA.
- **Roadmap (v10, nominal editable v11)** — tab rencana awal Des 2026–Jun 2027 dalam 6 periode
  (fondasi → HP → Maxim + nabung laptop → gym → laptop UT + ultah 20 →
  daftar + UKT UT), tampilan spreadsheet/timeline di desktop
  (Bulan | Keuangan & Target | Diet & Latihan | Skincare | Milestone) dan
  kartu per bulan di HP; bulan berjalan ditandai "Sekarang", milestone
  besar (HP, laptop, UKT, berat) berpenanda visual. Tiap bulan bisa
  expand **Detail checklist**; centangannya tersimpan di database D1
  (state yang sama, tanpa login) dan tidak mengubah data keuangan.
  Nominal/tanggal roadmap adalah estimasi hitungan rencana awal — ETA
  hidup mengikuti nominal nyata di tab Keuangan. Sejak v11 semua nominal
  roadmap (bertanda ✎) bisa diketuk untuk diedit inline di tempat tampil
  (satu sumber per konsep: berubah di semua bulan/checklist/milestone,
  tersimpan di D1 sebagai override `roadmapAmounts`, ada tombol reset ke
  plan awal). Membuka roadmap tidak mengubah data keuangan; sinkronisasi
  gaji XL/Maxim/gym/target HP-laptop-UKT dengan Keuangan hanya terjadi
  saat pengguna benar-benar mengedit di salah satu sisi. Surplus murni
  turunan (gaji [+Maxim] − pengeluaran plan [−gym]); dana awal/saldo
  mulai bisa diedit dengan prorate XL sebagai penyeimbang; anggaran
  skincare tahap 1/2 mulai Rp0 untuk diisi (belum ada nominal plan).
- **Database tanpa login (sejak v9)** — buka situs langsung masuk aplikasi;
  data utama satu state bersama di Cloudflare D1, dimuat saat dibuka dan
  disinkron debounce tiap `save()`. localStorage hanya cache offline +
  antrean sinkron. Export/Import JSON tetap ada. ⚠️ Tanpa login, siapa
  pun yang punya link bisa mengubah data — jangan bagikan link-nya.
- **Pusat Pengingat Web** — 4 jadwal (skincare pagi 07.15, re-apply
  sunscreen 12.30, rutinitas malam 21.00, eksfoliasi Rabu & Minggu 21.00),
  toggle aktif/nonaktif tersimpan, hitung mundur pengingat berikutnya yang
  hidup, tombol aktifkan notifikasi browser + tes notifikasi, banner/toast
  dalam aplikasi saat jadwal tiba, dan tawaran install PWA.
- **Export/Import JSON** seluruh data + reset ke 0 (dengan konfirmasi).

## Batasan notifikasi (penting, jujur)

Notifikasi browser bekerja saat web **terbuka** atau **terpasang sebagai
PWA**. Web statis tanpa server tidak bisa menjanjikan notifikasi terjadwal
saat aplikasi tertutup total — itu membutuhkan server push (Web Push +
backend yang mengirim pesan pada waktunya). Karena itu **pengingat chat
tetap menjadi cadangan utama**, dan Pusat Pengingat di web ini adalah
penguatnya. Pasang aplikasi ke home screen (PWA) agar mudah dibuka dan
notifikasinya lebih andal.

## Privasi

- Data aplikasi tersimpan di database D1 sebagai satu state bersama
  **tanpa login** (pilihan pemilik): siapa pun yang punya link situs
  bisa membaca & mengubahnya.
- Gemini API Key **tidak** ikut ke database — hanya di perangkat pengguna,
  dan hanya dikirim ke Google (`generativelanguage.googleapis.com`) saat
  pengguna menekan tombol analisis foto.
- Tidak ada analytics. Rajin Export JSON sebagai cadangan.

## Deploy

Live di https://2027-glow-up-life-os.pages.dev — Cloudflare Pages
terhubung ke repo GitHub ini; push ke branch `main` otomatis deploy
production (tanpa build command, output directory root).
CI/CD GitHub → Cloudflare Pages aktif sejak 22 Desember 2026.
