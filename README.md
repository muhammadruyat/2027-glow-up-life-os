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
| `sw.js` | Service worker: cache shell v12, network-first, `/api/*` tidak pernah di-cache |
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
- **Target Gadget & Kuliah UT (harga second Jogja v12)** — per kategori
  ada 2 dropdown (Kandidat A & Kandidat B) untuk HP dan untuk laptop;
  spek detail (layar/chipset/RAM/storage/kamera/baterai untuk HP;
  CPU/RAM/storage/layar/bobot/port untuk laptop) + kelebihan/kekurangan/
  cocok-untuk + jebakan varian hanya tampil setelah memilih, tabel
  berdampingan, dan panel **Kesimpulan** di kanan (mobile: di bawah
  tabel) yang dinamis mengikuti pasangan terpilih — dihitung dari skor
  atribut terstruktur (HP: kamera 35% / baterai 35% / performa 30%;
  laptop: kuliah UT 40% / multitasking 35% / portabilitas 25%), bukan
  teks statis. Tiap kandidat menampilkan **harga second Jogja hasil
  deep research 23 Des 2026** (kisaran listing + platform FB
  Marketplace Jogja/DIY + tanggal cek + catatan fullset/unit
  only/nego/waspada); harga listing berubah-ubah, cek ulang saat COD.
  Kandidat HP (realistis ≤±Rp2,5 jt): Redmi Note 12 Pro 5G
  (Rp2,25–2,60jt), Poco X5 5G (Rp1,90–2,80jt), Infinix Note 40 base
  4G ⚠️ (Rp2,30–2,40jt), Poco F4 5G (Rp2,20–2,50jt), iQOO Z7 5G
  (±Rp2,40jt fullset), Poco M6 Pro 4G ⚠️ (Rp2,40–2,45jt fullset),
  Samsung Galaxy A15 5G (±Rp2,50jt). Keluar karena di atas budget
  Jogja: A35 5G (median Rp3,50jt), Poco X6 5G (Rp3,65jt), A34 5G &
  Redmi Note 13 5G (median Rp2,80jt). Laptop (budget ±Rp3,5 jt):
  ThinkPad X390 (Rp3,55–5,00jt, median base Rp3,65jt, target
  Rp3,55jt), ThinkPad L480 (±Rp3,50jt), Dell Latitude 7490
  (±Rp3,20jt), ThinkPad X395 Ryzen 5 Pro (Rp3,00–3,50jt, waspada
  listing jauh di bawah pasar), ThinkPad X280 (±Rp3,40jt), ThinkPad
  L490 FHD (±Rp3,80jt mepet, garansi). Keluar: T480/T490/Swift 3
  Ryzen 5/Latitude 5410/EliteBook 840 G6 (median Jogja di atas
  budget). Checklist COD tetap + pengingat cek IMEI/LCD bekas (HP)
  dan layar FHD/CPU/baterai (laptop); budget target editable sinkron
  ETA.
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
