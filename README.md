# Website Karang Taruna - Demo Statis

Versi statis (HTML, CSS, JS) dari website Karang Taruna untuk presentasi ke client, termasuk **panel admin demo**.
Tidak butuh PHP, MySQL, atau hosting khusus. Total ukuran kurang dari 8 MB.

## Halaman publik

| File | Isi |
|------|-----|
| `index.html` | Beranda (hero, profil, berita, agenda, galeri) |
| `anggota.html` | Anggota dan pengurus per seksi (tab) |
| `jadwal.html` | Agenda terdekat dan tabel semua jadwal |
| `kas.html` | Saldo, pemasukan, pengeluaran, filter tanggal dan kategori |
| `kontak.html` | Info kontak, WhatsApp, form (validasi saja) |
| `berita.html` | Daftar berita |
| `berita/*.html` | Halaman detail tiap berita |

## Panel admin demo

Mulai dari `admin/index.html` atau lewat tautan "Buka panel admin demo" di banner atas.

| File | Isi |
|------|-----|
| `admin/index.html` | Dashboard dengan angka ringkasan |
| `admin/berita.html` | Tabel berita, tambah, edit, hapus |
| `admin/anggota.html` | Seksi dan anggota per bidang |
| `admin/jadwal.html` | Tabel jadwal kegiatan |
| `admin/kas.html` | Transaksi kas dan filter |
| `admin/galeri.html` | Foto galeri |
| `admin/pengaturan.html` | Form pengaturan situs |
| `admin/accounts.html` | Daftar akun contoh (bukan akun asli) |
| `admin/login.html` | Tampilan halaman login |

Perubahan di panel admin hanya tersimpan di tab browser (sessionStorage) dan kembali ke awal saat halaman di-reload. Ini sengaja supaya client bisa mencoba menambah atau mengedit data tanpa mengubah apa pun.

## Cara upload ke GitHub Pages

1. Buat repository **Public** di GitHub, contoh nama `WebsiteKarangTarunaTest1`.
2. Jalankan di folder ini:

```bash
git init
git add .
git commit -m "Demo statis website Karang Taruna"
git branch -M main
git remote add origin https://github.com/USERNAME/WebsiteKarangTarunaTest1.git
git push -u origin main
```

3. Di GitHub buka **Settings > Pages**:
   - Source: **Deploy from a branch**
   - Branch: **main**, folder **/ (root)**
   - Klik **Save**
4. Tunggu 1 sampai 2 menit, lalu buka `https://USERNAME.github.io/WebsiteKarangTarunaTest1/`

Tanpa terminal: di GitHub klik **Add file > Upload files**, seret seluruh isi folder ini (termasuk `assets`, `css`, `js`, `berita`, `admin`), lalu commit dan aktifkan Pages seperti langkah 3.

## Catatan versi demo

- Tidak ada backend. Login admin dan penyimpanan data tidak aktif.
- Form kontak hanya divalidasi di browser.
- Gambar sudah dikompres: foto pengurus maksimal 700px, foto kegiatan maksimal 1600px.
- Struktur folder:

```
.
├── index.html, anggota.html, jadwal.html, kas.html, kontak.html, berita.html
├── admin/            # panel admin demo
├── berita/           # detail berita
├── css/              # style.css (tema asli), demo.css, admin-demo.css
├── js/               # main.js, kas.js, demo-extra.js, admin.js
├── assets/img/       # logo, struktur, pengurus, kegiatan (sudah dikompres)
├── .nojekyll         # supaya GitHub Pages tidak memproses lewat Jekyll
└── README.md
```

Untuk website resmi dengan login dan panel admin sungguhan, gunakan versi PHP di `D:\Website Karang Taruna Utama 2`.
