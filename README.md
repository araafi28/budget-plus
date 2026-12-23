# Budget+ · aplikasi web

Prototipe aplikasi pencatat keuangan pribadi berbasis syariah. Isinya sama dengan prototipe Figma bagian A sampai F: catat transaksi, Auto Catat, arus kas, alokasi 70/15/10/5, dana darurat, zakat (penghasilan, simpanan, fitrah), simulasi pensiun, split bill, Academy berbentuk kartu cerita, serta dompet dan tujuan tabungan. Halaman Tren keuangan hanya ada di aplikasi web ini.

Budget+ tidak memegang dana, tidak terhubung ke bank atau e-wallet, dan tidak menyarankan produk investasi. Saldo dompet diisi dan disesuaikan sendiri oleh pengguna.

Aplikasi ini berupa berkas statis (HTML, CSS, JavaScript) tanpa server dan tanpa akun. Semua catatan tersimpan di browser perangkat yang dipakai.

**Buka aplikasinya:** https://araafi28.github.io/budget-plus/

**Pasang sebagai aplikasi:**
- Chrome Android: buka tautan di atas, ketuk menu ⋮ lalu *Instal aplikasi* atau *Tambahkan ke layar utama*.
- iPhone (Safari): ketuk tombol Bagikan lalu *Tambah ke Layar Utama*.
- Chrome komputer: klik ikon pasang (layar dengan panah) di ujung kanan kolom alamat, lalu *Instal*.

## Cara membuka

### Di komputer

Cara tercepat: klik dua kali `index.html`, lalu pilih Chrome. Semua fitur jalan. Bedanya hanya huruf: bila dibuka langsung dari berkas, Chrome memakai huruf bawaan sistem, bukan Plus Jakarta Sans.

Untuk tampilan persis seperti di HP, jalankan server kecil di folder ini lalu buka alamatnya di Chrome:

```
python -m http.server 8000
```

Lalu buka `http://localhost:8000`.

### Di HP (Chrome Android atau iPhone)

HP butuh alamat web, jadi folder ini perlu diunggah ke hosting statis gratis. Dua pilihan yang mudah:

**GitHub Pages**
1. Buat repositori publik baru di github.com, misalnya `budget-plus`.
2. Pilih *Add file → Upload files*, lalu seret seluruh isi folder ini (bukan foldernya). Klik *Commit changes*.
3. Buka *Settings → Pages*. Di *Branch* pilih `main` dan folder `/ (root)`, lalu *Save*.
4. Tunggu 1 sampai 2 menit. Alamatnya muncul di halaman yang sama, misalnya `https://namakamu.github.io/budget-plus/`.

**Netlify Drop**
1. Buka app.netlify.com/drop dan masuk dengan akun gratis.
2. Seret folder ini ke halaman tersebut. Alamat web langsung jadi.

Setelah terbuka di Chrome HP, pilih menu ⋮ lalu *Tambahkan ke layar utama*. Budget+ akan tampil seperti aplikasi biasa dan tetap bisa dibuka saat sinyal hilang.

**Pembaruan.** Aplikasi yang sudah dipasang tidak perlu dipasang ulang. Tutup Budget+ sepenuhnya (geser keluar dari daftar aplikasi terbuka), lalu buka lagi saat online: versi terbaru langsung dipakai. Catatan tetap aman karena tersimpan terpisah dari berkas aplikasi.

## Cara pakai singkat

- **Pindah tab dengan geser.** Di HP, geser jari ke kiri atau ke kanan untuk pindah antara Beranda, Catat, Budget, Zakat, dan Lainnya. Di komputer, pakai menu samping.
- **Memasukkan angka.** Di HP, nominal diketik lewat papan angka Budget+ (keyboard bawaan tidak muncul agar layar tidak tertutup). Tekan lama tombol hapus untuk mengosongkan. Di komputer, langsung ketik angka; titik ribuan muncul sendiri dan Enter menyimpan. Nominal juga bisa ditempel dari aplikasi lain, misalnya `Rp50.000,00` atau `1,5 jt`.
- **Memilih kategori, tanggal, dan bulan.** Ketuk isiannya untuk membuka lembar berisi kategori bergambar atau kalender (tanggal Masehi dengan bulan Hijriah di atasnya). Geser kalender ke samping untuk ganti bulan, atau ketuk nama bulannya untuk melompat ke bulan dan tahun lain. Di komputer bisa memakai tombol panah, Page Up, Page Down, dan Enter.
- **Isian Catat tidak hilang.** Bila sedang mengisi Catat lalu menggeser ke tab lain, isianmu tetap ada saat kembali (sampai halaman dimuat ulang).
- **Mencari catatan.** Kolom cari di Riwayat mengenali catatan, kategori, dompet, nominal, dan tanggal (misalnya `5 juni`). Kolom ini muncul bila bulan itu punya lebih dari enam catatan.
- **Zakat yang dibayar bertahap.** Pembayaran sebagian tetap dicatat dan sisanya tertulis sebagai *Masih kurang*. Zakat yang dibayar sekaligus setahun menutup bulan-bulan di tahun itu, jadi tidak ditagih dua kali.
- **Mode terang dan gelap.** Tombol bulan-matahari di Beranda atau di menu samping. Pilihan lain ada di *Pengaturan → Tampilan*, termasuk mengikuti tema perangkat.
- **Academy.** Ketuk cincin cerita. Geser atau ketuk sisi kanan untuk lanjut, sisi kiri untuk mundur. Tiap topik diakhiri kuis dua soal. Untuk keluar kapan saja: ketuk X di pojok kanan atas, geser kartu ke bawah, atau tekan tombol kembali di HP. Di komputer bisa pakai tombol panah, Esc, atau klik area gelap di luar kartu.
- **Tombol kembali.** Tombol kembali di HP dan panah kiri di atas halaman selalu menuju tempat yang sama.
  - Dari Catat, Budget, Zakat, dan Lainnya, kembali langsung ke Beranda.
  - Halaman lain kembali ke halaman tempat kamu membukanya. Contohnya, Academy yang dibuka dari Lainnya kembali ke Lainnya, lalu ke Beranda. Tombol Simpan di halaman ubah data juga kembali ke halaman asal.
  - Ganti bulan, sub-tab, atau saringan di halaman yang sama tidak menambah langkah kembali. Ringkasan bulanan yang sudah digeser ke Januari tetap kembali ke Beranda dalam sekali tekan.
  - Di Beranda, tekan kembali sekali untuk memunculkan pesan "Tekan kembali sekali lagi untuk keluar", lalu tekan sekali lagi untuk keluar aplikasi.
  - Pindah yang dibuka dari Beranda atau tab Catat setingkat tab Catat, jadi kembali ke Beranda. Pindah yang dibuka dari detail dompet, detail tujuan, atau Riwayat kembali ke halaman itu.
  - Menu titik tiga dan lembar konfirmasi: tombol kembali HP hanya menutup lembarnya, halaman di bawahnya tetap.
- **Dompet.** Buat dompet sebanyak yang dibutuhkan (tunai, rekening, e-wallet, tabungan), masing-masing dengan ikon dan warna. Sakelar *Hitung di buku kas* menentukan apakah saldonya ikut saldo Beranda, Ringkasan, dan jatah robo budgeting. Dompet di luar buku kas (garis putus-putus) cocok untuk tabungan tujuan, dana darurat, investasi, atau uang usaha, dan tetap dihitung untuk zakat maal.
- **Pindah.** Uang yang berpindah antardompet dicatat lewat *Pindah*, bukan sebagai pemasukan atau pengeluaran. Pindah ke dompet di luar buku kas tercatat sebagai *disisihkan*; pindah balik tercatat sebagai *diambil dari tabungan*. Bila saldo berbeda dengan rekening aslinya, pakai *Sesuaikan saldo* di detail dompet.
- **Tujuan.** Buat tujuan (misalnya motor atau liburan) lalu hitung dari setoran per bulan atau dari tanggal tercapai. Budget+ mengecek setorannya terhadap ruang menabung (jatah kebutuhan 70% dikurangi rata-rata pengeluaran dan setoran tujuan lain). Saldo dompet tujuannya menjadi progres.
- **Tren keuangan.** Buka dari kartu *Tren keuangan* di Beranda, *Lihat trennya* di Ringkasan, atau Lainnya. Isinya sisa pemasukan selama 3, 6, atau 12 bulan, arahnya, total semua dompet, dan kalender pengeluaran. Ketuk satu bulan atau satu tanggal untuk melihat rinciannya. Semuanya dihitung dari catatan yang sudah ada:
  - Bulan yang masih berjalan dibandingkan dengan bulan sebelumnya sampai tanggal yang sama.
  - Arahnya hanya memakai bulan yang sudah selesai dan muncul setelah ada tiga bulan penuh.
- **Arsip dan hapus.** Dompet bisa diarsipkan kapan saja (saldo tetap dihitung di total) dan dihapus bila saldonya Rp0. Tujuan bisa diubah, ditandai tercapai, atau dibatalkan lewat menu titik tiga.
- **Pembaruan dari versi lama.** Catatan yang dibuat sebelum ada fitur dompet otomatis masuk ke dompet *Tunai*, dengan saldo yang sama.
- **Coba dulu.** Di layar profil awal ada tombol *Coba dulu dengan data contoh* berisi catatan setahun milik Rafa, lengkap dengan dompet dan tujuannya. Pemasukan dan pengeluarannya berbeda tiap bulan: pindah kerja, kerja lepas, THR dan Lebaran, biaya kuliah, dan kurban. Hapus kapan saja lewat Beranda, atau pilih *Muat ulang data contoh* di Pengaturan supaya tanggalnya mengikuti hari ini. Beranda juga menawarkannya bila bulannya sudah berganti.

## Data dan privasi

- Catatan disimpan di `localStorage` browser dengan kunci `budgetplus.data.v1`. Tidak ada yang dikirim ke server.
- Data bisa hilang bila data browser dihapus. Cadangkan lewat *Pengaturan → Cadangkan data* (berkas `.json`), lalu pulihkan lewat *Pulihkan dari cadangan*.
- Bila penyimpanan browser penuh, Budget+ memberi tahu bahwa perubahan terakhir belum tersimpan dan menawarkan cadangan. Data yang rusak tidak langsung dihapus: salinannya disimpan dan bisa diunduh dari Beranda atau Pengaturan.
- Data di Chrome komputer dan Chrome HP terpisah. Untuk memindahkan, cadangkan di satu perangkat lalu pulihkan di perangkat lain.

## Gerak dan transisi

- Saat pertama kali dibuka, logo Hilal Alokasi tersusun dari empat pos alokasi (sekitar 2 detik, sekali per sesi, ketuk untuk melewati). Animasi ini tidak muncul lagi setelah profil dibuat.
- Ganti tema memakai lingkaran yang melebar dari tombol yang ditekan (View Transitions API di Chrome). Browser lain mendapat peralihan warna halus.
- Pindah layar memakai geser atau pudar 240 sampai 300 ms. Donat alokasi tergambar berurutan, bilah progres terisi dari kiri, dan saldo naik dari nol sekali saat aplikasi dibuka.
- Umpan balik tekan (tombol sedikit mengecil), pil aktif di navigasi bawah, toast dengan ikon, dan dialog berbentuk lembar bawah di HP terinspirasi prinsip gerak Gojek (Asphalt: *candid, contextual, witty*). Durasi dan kurvanya ditentukan sendiri karena Gojek tidak mempublikasikan angkanya.
- Bila perangkat meminta gerak dikurangi (pengaturan aksesibilitas), semua animasi dimatikan.

## Struktur berkas

```
index.html            kerangka halaman, menu samping, navigasi bawah
manifest.webmanifest  data pemasangan sebagai aplikasi
sw.js                 mode luring (ambil dari jaringan dulu, salinan bila luring)
css/style.css         tampilan, mode gelap, animasi, kartu cerita
js/parameter.js       semua angka acuan beserta sumbernya
js/hitung.js          rumus (zakat, alokasi, dana darurat, pensiun, split bill)
js/ikon.js            ikon garis
js/academy.js         isi Academy: kartu cerita, kuis, dan versi artikel
js/app.js             inti: data, navigasi, tema, gestur geser, dialog
js/contoh.js          data contoh setahun milik Rafa
js/pemilih.js         lembar pilihan kategori, tanggal, dan bulan
js/halaman-1.js       layar A dan B (onboarding, Beranda, Catat, Riwayat, Pengaturan)
js/halaman-2.js       layar C, D, E (Budget, Zakat, Pensiun, Academy, Split bill)
js/dompet.js          layar F (Dompet, Pindah, Tujuan, kelola dompet dan tujuan)
js/tren.js            halaman Tren keuangan (grafik dan kalender pengeluaran)
fonts/                Plus Jakarta Sans (lisensi OFL)
ikon/                 logo Hilal Alokasi dan ikon aplikasi (satu gambar untuk semua tempat)
uji/uji-hitung.js     147 uji rumus
```

## Mengubah angka acuan

Nisab, tarif zakat, zakat fitrah per jiwa, ambang OJK, persentase alokasi, dan tanggal Hijriah ada di `js/parameter.js` lengkap dengan sumbernya. Ubah di sana saja. Saat nisab baru terbit, pindahkan angka lamanya ke daftar `nisabLama` supaya bulan dan haul yang sudah lewat tetap dihitung dengan nisab yang berlaku waktu itu. Sesudah itu jalankan uji rumus:

```
node uji/uji-hitung.js
```

## Batasan prototipe

- Belum ada sinkronisasi antarperangkat dan belum ada notifikasi ke HP. Pengingat tampil di Beranda saat aplikasi dibuka.
- Fitur Premium (tabungan bersama, status lunas otomatis) baru berupa contoh tampilan.
- Hasil hitungan adalah perkiraan, bukan nasihat investasi atau fatwa.
