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
| `sw.js` | Service worker: cache shell v21, network-first, `/api/*` tidak pernah di-cache |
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
- **Semua data mulai dari 0** — saldo, pemasukan, pengeluaran, harga belanja,
  log transaksi/makanan/berat semuanya nol/kosong, kecuali nominal rencana
  yang memang sudah ditetapkan: target HP Rp3jt / laptop Rp4,5jt dan transport
  bensin Rp300.000/bln (v18) dan komponen pemasukan rencana acuan kontrak
  XL (v19, di bawah). Isi nominalmu sendiri di tab Keuangan; resep,
  database nutrisi, panduan latihan/skincare, dan jadwal pengingat tetap tersedia.
- **Transport bensin vs Trans Jogja (v18)** — kartu Transport di tab Roadmap
  **dan** Keuangan (satu sumber `state.transport`): mode aktif **Bensin**
  (default Rp300.000/bln, naik dari Rp250.000) atau **Trans Jogja** (tarif
  Rp5.400 pulang-pergi/hari × hari kerja default 26 = **Rp140.400/bln**, hemat
  **Rp159.600/bln** dari bensin pada angka default). Tarif, hari kerja, dan
  nominal bensin semuanya editable, hitungan selisih tampil transparan, dan
  baris pengeluaran Bensin/Trans Jogja di Keuangan selalu = biaya mode aktif
  sehingga surplus & ETA mengikuti mode terpilih. Di Roadmap, pengeluaran plan
  dasar adalah turunan (pengeluaran lain Rp1.461.107 + transport aktif), jadi
  surplus roadmap ikut bergerak saat mode/angka transport berubah. Catatan
  jujur di UI: Trans Jogja hemat tapi terikat jadwal/rute & waktu tempuh;
  bensin fleksibel tapi lebih mahal. Migrasi sekali jalan `transportV18`:
  nilai bensin lama persis Rp0/Rp250.000 naik ke Rp300.000, editan bensin lain
  dipertahankan, data keuangan lain tidak disentuh.
- **Pemasukan XL acuan kontrak (v19)** — kartu Pemasukan di Roadmap **dan**
  Keuangan (satu sumber `state.salary`): kontrak kemitraan 22 Des 2026–
  21 Mar 2027, 26 hari kerja. Komponen editable terpisah: **Insentif
  Kegiatan Rp2.550.000/bln** (cair tgl 5 bulan berikutnya, prorata bila
  tidak full) + **Insentif Penjualan ±Rp565.519/bln** bila target tercapai
  (20% UMK Kota Jogja 2026 Rp2.827.593, cair tgl 15) = total rencana
  **Rp3.115.519/bln**, menggantikan asumsi lama Rp3.175.387. Toggle
  skenario **dengan/tanpa insentif penjualan** (tidak dijamin) menggerakkan
  baris pemasukan Keuangan, surplus Roadmap/Keuangan, dan ETA bersama mode
  transport; surplus Jan default Rp1.354.412 (bensin, dengan penjualan)
  vs Rp788.893 (tanpa). BPJS Rp116.800/bln ditanggung perusahaan (info
  saja). Achieve target insentif Jan–Mar 2027 = milestone peluang
  perpanjangan kontrak; Apr–Jun bergantung perpanjangan itu. Nominal =
  rencana proyeksi: saldo aktual tetap 0 sampai **Catat** per komponen
  ditekan saat uang cair. Migrasi sekali jalan `salaryV19` tidak menimpa
  editan sesudahnya.
- **Rencana motor + katalog motor (v20)** — waterfall aktif **HP Rp3jt →
  Motor Second manual kopling Rp8jt** (editable sinkron Roadmap/Keuangan/
  Gadget); laptop UT + UKT **ditunda** (keluar waterfall, katalog laptop
  tetap disimpan berlabel ditunda). Roadmap: gaji cair tgl 5 Jan → **SIM C
  Rp250.000 + daftar Maxim top-up Rp50.000** milestone Januari, HP
  berikutnya, motor mengikuti ETA hitungan (tidak dikunci tanggal).
  Tab **Gadget & Motor**: dropdown Kandidat A/B motor + kesimpulan
  berbobot **Irit BBM 35% · Performa 25% · Perawatan 20% · Harga/kondisi
  20%**, 11 kandidat dari FB Marketplace DIY dicek 28 Des 2026 (Vixion
  NVL median ±Rp7,68jt kandidat utama; NVA/R15 V2 umumnya di atas budget,
  R15 V3/CBR K45G/GSX-R150 di atas budget — ditandai ⚠️ apa adanya) +
  checklist COD motor (surat/pajak/noka-nosin/kopling/test ride/balik
  nama estimasi). Motor khusus kerja/komuter solo; Maxim tetap Scoopy karbu 2011, jadi
  fairing/boncengan bukan penentu utama (v21). Migrasi sekali jalan `motorPlanV20`.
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
- **Target Gadget & Kuliah UT (harga second Jogja v17)** — per kategori
  ada 2 dropdown (Kandidat A & Kandidat B) untuk HP dan untuk laptop;
  spek detail + kelebihan/kekurangan/cocok-untuk + jebakan varian
  hanya tampil setelah memilih, tabel berdampingan, dan panel
  **Kesimpulan** di kanan (mobile: di bawah tabel) yang dinamis
  mengikuti pasangan terpilih — dihitung dari skor atribut
  terstruktur (HP: gaming 35% / baterai 20% / kamera 20% / cas cepat
  15% / microSD 10%; laptop: kuliah UT 30% / multitasking 25% /
  GPU 25% / portabilitas 20%), bukan teks statis. Tiap kandidat
  menampilkan **harga second Jogja hasil riset 23–24 Des 2026**
  (kisaran listing + platform FB Marketplace Jogja/DIY + tanggal cek
  + catatan fullset/batangan/nego/waspada); harga listing
  berubah-ubah, cek ulang saat COD. Kandidat HP budget **maks
  Rp3.000.000**, semua **wajib 5G + slot microSD + baterai
  ≥5.000mAh** — **total 16 kandidat** (puncak skor 8,4: Infinix GT 10
  Pro 5G & Realme 12+ 5G). **Baru v17 (deep research greget
  24 Des 2026, skor 7,9):** Samsung Galaxy M54 5G (Rp2,45–2,999jt
  median ±Rp2,72jt n=2, 108MP OIS + 6.000mAh, cas 25W kompromi),
  Realme 15T 5G (Rp2,75–2,95jt median Rp2,75jt n=9, baterai
  7.000mAh terbesar + 60W), Oppo A6 Pro 5G (±Rp2,95jt ⚠️ listing
  tunggal, 7.000mAh + 80W, verifikasi varian 5G/RAM). Jujur: tidak
  ada yang mengalahkan puncak 8,4 — chipset greget umumnya tanpa
  microSD, model microSD kelas atas masih >Rp3jt di Jogja. Target HP
  Rp3.000.000 sinkron Keuangan/Gadget/Roadmap. Laptop budget **maks
  Rp4.500.000** — **total 13 kandidat** (puncak ThinkPad X13 Gen 2
  AMD). **Baru v17:** NEC VersaPro VK540C (Ryzen 5 5500U Vega 7,
  ±971g, Rp3,35–3,85jt median Rp3,35jt, skor 8,75; keyboard Jepang
  non-backlit, baterai ±33Wh 2–3 jam, RAM soldered), Acer Aspire 5
  A515-45 (5500U, SSD 512GB, Rp4,50jt pas batas listing lama
  konfirmasi stok, skor 8,33), ThinkPad E14 Gen 4 AMD (Ryzen 3
  5425U, ±Rp3,85jt garansi 1 bulan, skor 8,31; cek panel TN/IPS +
  battery report). Jujur: tidak ada yang mengalahkan X13 Gen 2
  secara total ≤Rp4,5jt. Migrasi katalog sekali jalan v17
  (`catalogVersion` naik ke 17) hanya menaikkan versi + membersihkan
  pilihan gadget tak valid — editan pengguna & data keuangan (0)
  tidak ditimpa. Checklist COD + cek tray microSD/sinyal 5G/IMEI/LCD
  bekas (HP), layar FHD/CPU/baterai/GPU (laptop), dan keyboard
  Jepang/baterai NEC; budget target editable sinkron ETA.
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
  Sejak v18 nominal transport (bensin/tarif TJ/hari kerja) juga editable
  inline di Roadmap dan sinkron dua arah dengan Keuangan.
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
