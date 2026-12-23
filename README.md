# 2027 Glow-Up & Life OS 🦕

Aplikasi web mandiri (SPA satu file) untuk misi glow-up 2027: keuangan,
diet & AI food scan, gym & skincare, target gadget, dan persiapan kuliah UT.
Bahasa Indonesia, mobile-first, tema dark glassmorphism obsidian.

© nadasaurus

## Cara menjalankan lokal

Tidak ada build step. Cukup sajikan folder ini dengan server statis apa pun:

```bash
# Python
python3 -m http.server 8000
# lalu buka http://localhost:8000
```

atau

```bash
npx serve .
```

Membuka `index.html` langsung lewat `file://` juga bisa untuk fitur utama,
tetapi service worker/PWA dan notifikasi butuh `http://localhost` atau HTTPS.

## Deploy ke Cloudflare Pages (via GitHub)

1. Push folder ini ke repository GitHub (isi folder ini = root repo).
2. Di Cloudflare Dashboard → **Workers & Pages → Create → Pages →
   Connect to Git**, pilih repository tersebut.
3. Pengaturan build:
   - **Production branch:** `main`
   - **Build command:** kosongkan / *none* (tidak ada build)
   - **Build output directory:** `/` (root)
4. Deploy. Setiap push ke `main` akan ter-deploy otomatis.

Tidak perlu environment variable, database, atau secret apa pun —
semua data pengguna tersimpan di `localStorage` browser masing-masing.

## Struktur file

| File | Isi |
| --- | --- |
| `index.html` + `style.css` + `app.js` | Aplikasi SPA (Chart.js via CDN opsional, ada fallback canvas) |
| `manifest.webmanifest` | Manifest PWA |
| `icon.svg` | Ikon aplikasi (SVG teks) |
| `sw.js` | Service worker: cache shell, network-first untuk navigasi, klik notifikasi membuka/fokus aplikasi |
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
- **ETA waterfall berurutan** — HP → Laptop UT → UKT UT (budget editable,
  mulai dari 0). Kekurangan kumulatif dibagi surplus dan dihitung mengalir
  dari tanggal hari ini. Saat data masih 0, statusnya "Menunggu data".
- **Diet & AI Food Scan** — **Kebutuhan Bahan** (sebelum buku resep): 16
  bahan selaras resep/checklist dengan jumlah per minggu editable, tampilan
  Minggu 1–4 dan total sebulan (4× mingguan), harga per satuan editable
  mulai Rp0, estimasi biaya per minggu & sebulan otomatis, tersinkron dua
  arah dengan harga checklist belanja. Checklist belanja mingguan per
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
- **Target Gadget & Kuliah UT** — perbandingan HP bekas (Samsung A34 5G &
  sekelas, tanpa harga pasar spesifik karena harga bekas berubah-ubah),
  ThinkPad T480/T490 vs Acer Swift 3 Ryzen 5, checklist COD/cek unit,
  budget editable yang sinkron dengan ETA.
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

- Semua data (termasuk Gemini API Key bila diisi) tersimpan hanya di
  `localStorage` perangkat pengguna.
- API key hanya dikirim ke Google (`generativelanguage.googleapis.com`)
  saat pengguna menekan tombol analisis foto.
- Tidak ada analytics, tidak ada backend, tidak ada akun.

## Deploy

Live di https://2027-glow-up-life-os.pages.dev — Cloudflare Pages
terhubung ke repo GitHub ini; push ke branch `main` otomatis deploy
production (tanpa build command, output directory root).
CI/CD GitHub → Cloudflare Pages aktif sejak 22 Desember 2026.
