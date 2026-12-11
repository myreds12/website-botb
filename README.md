# Battle of the Bands: sistem tiket konser

Website tiket, panel admin, dan pembayaran Xendit dalam satu server Node.js. Data disimpan di **SQLite**. Tidak perlu `npm install` dan tidak ada proses build.

## Struktur folder

```
BOTB/
├── server.js           Server: website, admin, API, database, Xendit, email (satu file, tanpa dependensi)
├── seed.json           Data awal (konten situs, kategori, event, S&K, pesanan contoh)
├── .env                Rahasia: key Xendit, password admin (JANGAN dibagikan / di-commit)
├── .env.example        Contoh isi .env
├── data/               Dibuat otomatis: botb.db (database) + uploads/ (gambar hero). BACKUP folder ini
├── index.html          Website (beranda, event, beli tiket, info/S&K)   → /
├── checkout.html       Halaman pembayaran                              → /checkout.html
├── css/  js/  img/
├── admin/              Panel admin (wajib login)                       → /admin
└── shared/
    ├── botb-data.js        Klien API yang dipakai website & admin
    ├── qr.js               Pembuat QR Code (dipakai server untuk email & browser untuk e-ticket)
    └── venue-sarbini.json  Denah awal Balai Sarbini: 1.218 kursi (disalin ke database saat pertama jalan)
```

Denah kursi diambil dari gambar arsitek *Seating Layout Main Hall*. ID kursi berformat `SEKTOR-BARIS-NOMOR`, misalnya `A-3-7` (baris 1 paling dekat panggung). Untuk balkon dipakai kode `BA`, `BB`, `BF`, dan `BG`. Sektor tiap kategori tiket diatur di Admin › Kategori Tiket.

## Menjalankan

Butuh **Node.js 22.13+ atau 24+** (modul bawaan `node:sqlite`). Dari folder `BOTB`:

```
cp .env.example .env      # lalu isi XENDIT_SECRET_KEY dan ADMIN_PASSWORD
node server.js
```

- Website: http://localhost:8080/
- Admin: http://localhost:8080/admin (username & password dari `.env`)

Saat pertama jalan, server membuat `data/botb.db` dan mengisinya dari `seed.json`.

Server hanya menyajikan file publik (`index.html`, `checkout.html`, `css/`, `js/`, `img/`, `admin/`, `shared/`, `uploads/`). `.env`, `server.js`, `seed.json`, `data/`, dan `_dokumen/` tidak bisa diakses dari browser.

## Keamanan yang sudah ditangani server

- **Harga dihitung server** dari database. Harga yang dikirim browser diabaikan, sehingga nominal invoice Xendit tidak bisa diubah pembeli.
- **Kuota & kursi dikunci di server.** Kursi yang sudah dipesan (lunas atau menunggu bayar) tidak bisa dipesan orang lain. Kategori yang *Habis* ditolak.
- Pesanan menunggu otomatis **batal setelah `ORDER_HOLD_MINUTES`** (default 60 menit), lalu kursi & kuota dilepas. Invoice Xendit memakai batas waktu yang sama.
- **Admin wajib login.** Sesi memakai cookie HttpOnly. Ada batas 10 percobaan login per 15 menit.
- **Webhook Xendit diverifikasi** dengan `x-callback-token`.
- Data publik (`/api/public`) tidak memuat nama/email pembeli. Yang dikirim hanya jumlah terjual & kursi terpakai.

## Pembayaran Xendit

- Isi `XENDIT_SECRET_KEY` di `.env`. Key `xnd_development_...` berarti **mode test** (tanpa dana sungguhan). Key `xnd_production_...` berarti **live**.
- Alur pembayaran:
  1. Pembeli klik *Bayar via Xendit* di checkout.
  2. Server membuat invoice (`POST /v2/invoices`) dan pembeli diarahkan ke halaman Xendit.
  3. Setelah bayar, pembeli kembali ke checkout.
  4. Status pesanan diperbarui lewat **webhook** atau pengecekan status.
  5. Pesanan menjadi **Lunas** dan e-ticket terbit.
- Daftarkan webhook di Dashboard Xendit › Settings › Webhooks › *Invoices paid*: `https://domainanda.com/api/xendit/webhook`. Salin *verification token* ke `XENDIT_CALLBACK_TOKEN`.
- Simulasi pembayaran (tanpa Xendit) aktif secara default di mode test dan **mati otomatis di mode live**. Pengaturannya ada di `ALLOW_SIMULATION`.

### API

| Endpoint | Fungsi |
|---|---|
| `GET /api/public` | Konten situs, kategori, kuota terjual, kursi terpakai |
| `POST /api/orders` | Buat pesanan (divalidasi server) |
| `GET /api/orders/:id` | Status pesanan |
| `POST /api/orders/:id/pay` | Buat / ambil invoice Xendit |
| `POST /api/orders/:id/check` | Cek status invoice ke Xendit |
| `POST /api/orders/:id/cancel` | Batalkan pesanan menunggu |
| `POST /api/orders/:id/simulate` | Simulasi hasil bayar (hanya jika diizinkan) |
| `POST /api/xendit/webhook` | Callback Xendit |
| `/api/admin/*` | Login, data, ubah konten, pesanan, reset, impor (wajib login) |

## Deploy ke VPS (Ubuntu)

```bash
# 1. Node.js 24
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo bash - && sudo apt install -y nodejs nginx

# 2. Upload folder BOTB (tanpa _dokumen/ dan data/) ke /var/www/botb, lalu:
cd /var/www/botb && cp .env.example .env && nano .env
#    isi: XENDIT_SECRET_KEY, XENDIT_CALLBACK_TOKEN, ADMIN_PASSWORD,
#         PUBLIC_URL=https://tiket.domainanda.com, HOST=127.0.0.1
#    penjualan sungguhan: DEMO_SEATS=false, SEED_DEMO_ORDERS=false

# 3. Jalankan sebagai service (otomatis hidup lagi saat reboot)
sudo npm i -g pm2 && pm2 start server.js --name botb && pm2 save && pm2 startup
```

Contoh Nginx (`/etc/nginx/sites-available/botb`). Pasang HTTPS dengan `sudo certbot --nginx`.

```nginx
server {
  server_name tiket.domainanda.com;
  client_max_body_size 15m;
  location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

**Backup:** salin folder `data/` secara berkala, misalnya `cp data/botb.db backup/botb-$(date +%F).db` lewat cron. Bisa juga lewat Admin › Pengaturan › *Unduh cadangan (JSON)*.

**Update kode:** timpa file lalu `pm2 restart botb`. Folder `data/` tidak tersentuh.

## Alur pembelian

1. **Beranda** › *Beli tiket*.
2. **Pendukung:** Bulungan / Teladan / Mahakam / Umum (diambil dari nama tim di Konten Beranda).
3. **Kategori:** Platinum / Gold / Silver / Bronze. Harga, kuota, dan sektor diatur di Admin › Kategori Tiket.
4. **Kursi:** denah aktif (Admin › Denah Venue) menyorot sektor kategori terpilih. Pembeli memilih sampai 6 kursi.
5. **Checkout:** ringkasan (harga × jumlah kursi), lalu isi nama, no. KTP (16 digit), no. HP, dan email.
6. **Pembayaran:** Xendit, atau simulasi lokal di mode test.
7. **E-ticket:** 1 QR per kursi, tampil di halaman pembayaran dan dikirim ke email. QR berisi kode tiket + tanda tangan HMAC, jadi tidak bisa dipalsukan.
8. **Penukaran gelang di venue:** Admin › *Penukaran Gelang*. Petugas memindai QR (scanner USB/Bluetooth atau kamera HP), mencocokkan nama & NIK dengan KTP, lalu menekan *Tukar gelang*. QR yang sudah ditukar ditolak bila dipindai lagi.

Halaman pembayaran/e-ticket dilindungi kunci acak di tautan (`checkout.html?order=…&key=…`). NIK dan no. HP disamarkan di halaman pembeli dan tampil lengkap hanya di admin.

### Denah venue (untuk konser berikutnya)

Admin › **Denah Venue** menyimpan banyak denah, sehingga situs yang sama bisa dipakai untuk konser di venue lain.

1. *Buat denah baru* › isi nama venue & kota › pilih template (**Kosong**, **Teater**, atau **Konser hall**). Bisa juga *Duplikat* denah yang ada.
2. Di editor, tiap sektor diatur dengan parameter, dan pratinjau berubah langsung:
   - **Blok kotak:** jumlah baris, kursi per baris, tambah kursi tiap baris (untuk blok trapesium), posisi kiri–kanan, jarak dari panggung, sudut putar.
   - **Tribun lengkung:** jumlah baris, jarak dari panggung, sudut kiri & kanan; kursi per baris otomatis mengikuti panjang lengkung (atau isi angka sendiri).
   - Klik kursi di pratinjau untuk menghapusnya (lorong, tiang, kursi kamera). Klik lagi untuk mengembalikan.
   - Tombol *Duplikat sektor* dan *Cermin kiri–kanan* mempercepat denah simetris. Kursi yang bertumpuk tampil merah.
3. *Simpan denah*, lalu **Pakai untuk konser**. Nama venue & kota di situs ikut berganti.
4. Tentukan kategori langsung di denah: di bawah daftar denah ada kartu **Kategori tiket di denah**. Pilih Platinum / Gold / Silver / Bronze / Tidak dijual, lalu klik sektor di denah (atau pilih lewat daftar sektor), kemudian *Simpan kategori*. Kuota tidak boleh melebihi jumlah kursi; tombol *Samakan kuota dengan jumlah kursi* membantu. Pemetaan yang sama juga bisa diubah lewat Admin › Kategori Tiket.

Kode kursi selalu `SEKTOR-BARIS-NOMOR` (baris 1 paling dekat panggung). Denah Balai Sarbini berasal dari gambar arsitek, jadi tidak bisa diubah; duplikat dulu kalau perlu versi lain. Denah yang sedang dipakai tidak bisa dihapus. Ganti denah sebaiknya sebelum penjualan dibuka, karena pesanan lama tetap memakai kode kursi denah sebelumnya.

### Email e-ticket

Atur SMTP di `.env` (`SMTP_HOST`, `SMTP_PORT` 465/587, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`). Bisa memakai Gmail (App Password), email hosting, atau layanan seperti Brevo/Mailgun SMTP.

Tanpa SMTP, e-ticket tetap dibuat dan disimpan di `data/outbox/<ID>.html`. Admin bisa membukanya lewat detail pesanan › *Lihat email*, dan juga ada tombol *Kirim ulang email*.

Isi `PUBLIC_URL` agar email memuat tautan "Lihat e-ticket online".

### Uji coba simulasi

Kartu uji simulasi: `4000 0000 0000 0002` berhasil, `4000 0000 0000 0010` ditolak.

## Pengembangan berikutnya

- Beberapa akun admin dengan peran (admin, staf loket).
