/* Budget+ · Academy: materi literasi keuangan dari dasar ke lanjut.
   Tiap topik punya kartu cerita (5–7 slide + kuis kecil) dan versi artikel lengkap. */
(function (root) {
  'use strict';
  root.BP_ACADEMY = [
    {
      id: 'arus-kas',
      pendek: 'Arus kas',
      warna: 'hijau',
      cerita: [
        { ikon: 'dompet', judul: 'Pengelolaan arus kas', teks: 'Kenali uang yang masuk dan keluar tiap bulan, lalu sisihkan di awal.', sampul: true },
        { ikon: 'ulang', judul: 'Apa itu arus kas?', teks: 'Catatan uang masuk dan keluar dalam satu periode, biasanya sebulan. Kalau uang masuk lebih besar, arus kasmu positif dan ada ruang menabung.' },
        { ikon: 'catat', judul: 'Catat semua transaksi', teks: 'Jajan harian dan langganan kecil mudah terlewat, padahal besar kalau dijumlahkan sebulan.', sorot: 'Rp25.000 sehari = Rp750.000 sebulan' },
        { ikon: 'budget', judul: 'Kelompokkan per kategori', teks: 'Pisahkan makanan, transportasi, tagihan, dan cicilan. Dari sini terlihat pos terbesar yang masih bisa dikurangi.' },
        { ikon: 'celengan', judul: 'Sisihkan di awal', teks: 'Begitu gaji atau uang saku masuk, sisihkan tabungan, dana darurat, dan zakat. Belanjakan sisanya, jangan menabung dari sisa belanja.' },
        { ikon: 'dompet', judul: 'Contoh hitungannya', teks: 'Pemasukan Rp8.000.000 dan pengeluaran Rp4.550.000.', sorot: 'Arus kas bersih Rp3.450.000' },
        { ikon: 'perisai', judul: 'Batas sehat OJK', teks: 'Dari pendapatan: konsumsi paling banyak 70%, cicilan paling banyak 30%, tabungan paling sedikit 10%. Cek angkamu di fitur Cek arus kas.' }
      ],
      kuis: [
        { tanya: 'Pemasukan Rp6.000.000 dan pengeluaran Rp4.500.000. Berapa arus kas bersihnya?', pilihan: ['Rp1.500.000', 'Rp10.500.000', 'Rp4.500.000'], benar: 0, jelas: 'Arus kas bersih = pemasukan − pengeluaran = Rp6.000.000 − Rp4.500.000 = Rp1.500.000.' },
        { tanya: 'Kapan sebaiknya menyisihkan tabungan?', pilihan: ['Dari sisa belanja di akhir bulan', 'Begitu pemasukan diterima', 'Hanya saat ada bonus'], benar: 1, jelas: 'Sisihkan di awal supaya tabungan tidak bergantung pada sisa belanja.' }
      ],
      judul: 'Pengelolaan arus kas',
      tingkat: 'Dasar',
      menit: 5,
      ringkas: 'Kenali uang yang masuk dan keluar tiap bulan, lalu sisihkan di awal.',
      pembuka: 'Arus kas adalah catatan uang yang masuk dan keluar dalam satu periode, biasanya sebulan. Kalau uang masuk lebih besar dari uang keluar, arus kasmu positif dan ada ruang untuk menabung.',
      bagian: [
        ['1. Catat semua transaksi', 'Catat setiap pemasukan dan pengeluaran, sekecil apa pun. Tanpa catatan, jajan harian dan biaya langganan mudah terlewat, padahal jumlahnya besar kalau dijumlahkan sebulan.'],
        ['2. Kelompokkan per kategori', 'Pisahkan pengeluaran ke kategori seperti makanan, transportasi, tagihan, dan cicilan. Dari sini terlihat pos mana yang paling besar dan mana yang masih bisa dikurangi.'],
        ['3. Sisihkan di awal', 'Begitu gaji atau uang saku masuk, langsung sisihkan untuk tabungan, dana darurat, dan zakat. Belanjakan sisanya, jangan menabung dari sisa belanja.'],
        ['4. Tinjau tiap akhir bulan', 'Bandingkan pemasukan dan pengeluaran bulan ini. Contoh: pemasukan Rp8.000.000 dan pengeluaran Rp4.550.000 berarti arus kas bersihmu Rp3.450.000. Fitur Cek arus kas di Budget+ membandingkan porsi konsumsi, cicilan, dan tabunganmu dengan batas sehat dari OJK.']
      ],
      ingat: [
        ['Catat dulu, baru atur', 'Angka yang jelas memudahkan keputusan.'],
        ['Sisihkan di awal', 'Tabungan, dana darurat, dan zakat lebih dulu.'],
        ['Tinjau tiap bulan', 'Arus kas positif berarti ada ruang menabung.']
      ]
    },
    {
      id: 'pinjol-paylater-slik',
      pendek: 'Pinjol & paylater',
      warna: 'oranye',
      cerita: [
        { ikon: 'peringatan', judul: 'Risiko pinjol, paylater, dan SLIK', teks: 'Pakai sekarang, bayar nanti tetap utang. Kenali risikonya sebelum memakai.', sampul: true },
        { ikon: 'perisai', judul: 'Pastikan berizin', teks: 'Cek nama penyelenggara di daftar resmi OJK atau tanyakan ke Kontak OJK 157 sebelum mengajukan.' },
        { ikon: 'gembok', judul: 'Kenali ciri pinjaman ilegal', teks: 'Meminta akses kontak dan galeri ponsel, biaya dan bunga tidak jelas, serta menagih dengan ancaman.' },
        { ikon: 'kalender', judul: 'Paylater tetap utang', teks: 'Denda keterlambatan bisa menumpuk. Hitung semua cicilan bersama, jangan per aplikasi.' },
        { ikon: 'dokumen', judul: 'Apa itu SLIK?', teks: 'Catatan riwayat kredit di OJK. Sejak 31 Juli 2025 tunggakan pinjaman daring ikut tercatat, dan riwayat buruk bisa membuat pengajuan KPR atau kredit ditolak.' },
        { ikon: 'budget', judul: 'Jaga batas 30%', teks: 'Total cicilan sebaiknya tidak lebih dari 30% penghasilan bulanan.', sorot: 'Penghasilan Rp8.000.000 → cicilan maks. Rp2.400.000' },
        { ikon: 'lonceng', judul: 'Pakai dengan aman', teks: 'Masukkan cicilan ke Auto Catat agar diingatkan 3 hari sebelum jatuh tempo. Hindari gali lubang tutup lubang; hubungi penyelenggara sebelum menunggak.' }
      ],
      kuis: [
        { tanya: 'Penghasilanmu Rp5.000.000 per bulan. Berapa batas total cicilan yang sehat?', pilihan: ['Rp2.500.000', 'Rp1.500.000', 'Rp3.500.000'], benar: 1, jelas: '30% × Rp5.000.000 = Rp1.500.000, untuk semua cicilan dari seluruh aplikasi.' },
        { tanya: 'Mana ciri pinjaman online ilegal?', pilihan: ['Terdaftar dan diawasi OJK', 'Biaya dan bunga dijelaskan di awal', 'Meminta akses kontak dan galeri ponsel'], benar: 2, jelas: 'Penyelenggara berizin tidak boleh meminta akses kontak dan galeri. Cek daftar resmi OJK.' }
      ],
      judul: 'Risiko pinjol, paylater, dan SLIK',
      tingkat: 'Dasar',
      menit: 6,
      ringkas: 'Cara kerja utang digital dan dampak telat bayar pada riwayat kreditmu.',
      pembuka: 'Pinjaman daring (sekarang disebut pindar, dulu pinjol) dan paylater membuat belanja terasa mudah: pakai sekarang, bayar nanti. Kemudahan ini tetap utang. Ada biaya, ada denda bila telat, dan ada catatan di riwayat kreditmu.',
      bagian: [
        ['1. Pastikan penyelenggaranya berizin', 'Cek nama penyelenggara di daftar resmi OJK atau tanyakan ke Kontak OJK 157. Waspadai ciri pinjaman ilegal: meminta akses ke kontak dan galeri ponsel, biaya dan bunga tidak jelas, serta menagih dengan ancaman.'],
        ['2. Paylater tetap dihitung utang', 'Cicilan paylater adalah utang seperti cicilan lain. Denda keterlambatan bisa menumpuk sehingga tagihan bulan berikutnya makin berat. Hitung semua cicilan bersama, jangan per aplikasi.'],
        ['3. Apa itu SLIK?', 'SLIK (Sistem Layanan Informasi Keuangan) adalah catatan riwayat kredit di OJK. Sejak 31 Juli 2025, tunggakan pinjaman daring ikut tercatat. Riwayat yang buruk bisa membuat pengajuan KPR, kredit kendaraan, atau modal usaha ditolak di kemudian hari.'],
        ['4. Jaga batas sehat 30%', 'Total cicilan sebaiknya tidak lebih dari 30% penghasilan bulanan (acuan OJK). Sejak 2026 batas ini juga dipakai untuk pinjaman daring. Contoh: penghasilan Rp8.000.000 berarti total cicilan paling banyak Rp2.400.000.'],
        ['5. Cara aman memakainya', 'Masukkan setiap cicilan ke Auto Catat supaya Budget+ mengingatkan tiga hari sebelum jatuh tempo. Hindari gali lubang tutup lubang. Bila mulai kesulitan membayar, hubungi penyelenggara untuk mencari jalan keluar sebelum menunggak.']
      ],
      ingat: [
        ['Pinjam hanya di penyelenggara berizin', 'Cek daftar resmi OJK sebelum mengajukan.'],
        ['Cicilan maksimal 30%', 'Hitung semua cicilan dari seluruh aplikasi.'],
        ['Bayar sebelum jatuh tempo', 'Riwayat kredit yang bersih memudahkan pengajuan di masa depan.']
      ]
    },
    {
      id: 'dana-darurat',
      pendek: 'Dana darurat',
      warna: 'biru',
      cerita: [
        { ikon: 'perisai', judul: 'Dana darurat', teks: 'Cadangan untuk kejadian tak terduga, supaya tidak perlu berutang.', sampul: true },
        { ikon: 'kesehatan', judul: 'Untuk apa?', teks: 'Kehilangan pekerjaan, sakit, atau perbaikan yang mendesak. Bukan untuk liburan atau belanja diskon.' },
        { ikon: 'pengguna', judul: 'Berapa targetnya?', teks: 'Anjuran OJK: lajang 3–6×, punya tanggungan 6–12×, dan pekerja lepas minimal 6× pengeluaran bulanan.' },
        { ikon: 'dompet', judul: 'Contoh', teks: 'Pengeluaran Rp5.000.000 sebulan dan berstatus lajang.', sorot: 'Target Rp15.000.000 sampai Rp30.000.000' },
        { ikon: 'gembok', judul: 'Di mana menyimpannya?', teks: 'Terpisah dari rekening harian, aman, dan mudah dicairkan, misalnya tabungan syariah. Hindari instrumen yang nilainya bisa turun tajam.' },
        { ikon: 'celengan', judul: 'Cara mengumpulkan', teks: 'Sisihkan di awal bulan dan catat setiap setoran. Usulan alokasi Budget+ menyarankan 15% pendapatan.' },
        { ikon: 'ulang', judul: 'Setelah dipakai', teks: 'Catat penarikannya, lalu isi kembali secepatnya agar siap untuk kejadian berikutnya.' }
      ],
      kuis: [
        { tanya: 'Rafa lajang dengan pengeluaran Rp4.000.000 per bulan. Berapa target awal dana daruratnya?', pilihan: ['Rp12.000.000', 'Rp4.000.000', 'Rp48.000.000'], benar: 0, jelas: 'Target awal lajang = 3 × pengeluaran bulanan = 3 × Rp4.000.000 = Rp12.000.000.' },
        { tanya: 'Mana tempat yang paling cocok untuk dana darurat?', pilihan: ['Saham yang nilainya naik turun', 'Tabungan syariah terpisah dari rekening harian', 'Dompet untuk belanja harian'], benar: 1, jelas: 'Dana darurat harus aman, mudah dicairkan, dan tidak ikut terbelanjakan.' }
      ],
      judul: 'Dana darurat',
      tingkat: 'Menengah',
      menit: 5,
      ringkas: 'Berapa yang perlu disiapkan, di mana menyimpannya, dan kapan memakainya.',
      pembuka: 'Dana darurat adalah uang cadangan untuk kejadian yang tidak terduga, misalnya kehilangan pekerjaan, sakit, atau perbaikan yang mendesak. Tanpa dana darurat, kejadian seperti ini sering ditutup dengan utang.',
      bagian: [
        ['1. Berapa yang perlu disiapkan?', 'Anjuran OJK: lajang berpenghasilan tetap 3–6 kali pengeluaran bulanan, punya tanggungan 6–12 kali, dan pekerja lepas minimal 6 kali. Contoh: pengeluaran Rp5.000.000 sebulan dan berstatus lajang berarti target Rp15.000.000 sampai Rp30.000.000.'],
        ['2. Di mana menyimpannya?', 'Simpan terpisah dari rekening harian agar tidak terpakai, di tempat yang aman dan mudah dicairkan, misalnya tabungan syariah. Hindari menyimpan dana darurat di instrumen yang nilainya bisa turun tajam.'],
        ['3. Cara mengumpulkannya', 'Sisihkan di awal bulan. Usulan alokasi Budget+ menyarankan 15% pendapatan untuk dana darurat. Catat setiap setoran supaya progresnya terlihat. Kejar target awal dulu, lalu lanjutkan ke target penuh.'],
        ['4. Kapan boleh dipakai?', 'Hanya untuk keadaan yang mendesak dan tidak terduga, bukan untuk liburan atau belanja diskon. Setelah dipakai, catat penarikannya dan isi kembali secepatnya.']
      ],
      ingat: [
        ['Sesuaikan dengan statusmu', 'Makin banyak tanggungan, makin besar targetnya.'],
        ['Pisahkan dari rekening harian', 'Supaya tidak ikut terbelanjakan.'],
        ['Isi kembali setelah dipakai', 'Dana darurat harus siap untuk kejadian berikutnya.']
      ]
    },
    {
      id: 'investasi-syariah',
      pendek: 'Investasi syariah',
      warna: 'emas',
      cerita: [
        { ikon: 'grafik', judul: 'Investasi syariah dasar', teks: 'Membantu uang tumbuh untuk tujuan jangka panjang seperti pensiun.', sampul: true },
        { ikon: 'zakat', judul: 'Prinsip syariah', teks: 'Dijalankan tanpa riba, tanpa ketidakjelasan berlebihan (gharar), dan tanpa untung-untungan (maysir).' },
        { ikon: 'perisai', judul: 'Siapkan dasarnya dulu', teks: 'Arus kas sehat, tidak ada utang konsumtif yang memberatkan, dan dana darurat sudah terkumpul.' },
        { ikon: 'celengan', judul: 'Reksa dana syariah', teks: 'Pasar uang berisiko rendah dan cocok untuk jangka pendek. Pendapatan tetap dan saham berpotensi hasil lebih tinggi, tetapi nilainya lebih naik turun.' },
        { ikon: 'dokumen', judul: 'Sukuk dan saham syariah', teks: 'Sukuk negara ritel adalah surat berharga syariah dari pemerintah untuk perorangan. Saham syariah masuk Daftar Efek Syariah (DES) OJK.' },
        { ikon: 'peringatan', judul: 'Cek legalitas', teks: 'Pastikan produk dan aplikasinya berizin dan diawasi OJK. Waspadai janji hasil pasti yang terlalu tinggi.' },
        { ikon: 'kalender', judul: 'Mulai kecil dan rutin', teks: 'Setor rutin setiap bulan walau kecil. Usulan alokasi Budget+ menyarankan 10% pendapatan untuk pensiun.', sorot: 'Simulasi hanyalah perkiraan' }
      ],
      kuis: [
        { tanya: 'Apa yang sebaiknya disiapkan sebelum mulai berinvestasi?', pilihan: ['Pinjaman untuk modal investasi', 'Dana darurat dan arus kas yang sehat', 'Tidak perlu persiapan apa pun'], benar: 1, jelas: 'Investasi memakai uang yang tidak kamu perlukan dalam waktu dekat, jadi dana darurat dulu.' },
        { tanya: 'Ada tawaran investasi dengan hasil pasti 10% per bulan. Sikap yang tepat?', pilihan: ['Waspada dan cek izinnya di OJK', 'Langsung ikut sebelum kuota habis', 'Ajak teman supaya dapat bonus'], benar: 0, jelas: 'Hasil pasti yang terlalu tinggi adalah tanda bahaya. Cek izin di OJK atau Kontak OJK 157.' }
      ],
      judul: 'Investasi syariah dasar',
      tingkat: 'Menengah',
      menit: 7,
      ringkas: 'Kenali produk investasi syariah dan cara memulainya dengan aman.',
      pembuka: 'Investasi membantu uang tumbuh untuk tujuan jangka panjang seperti pensiun. Investasi syariah dijalankan tanpa riba, tanpa ketidakjelasan yang berlebihan (gharar), dan tanpa untung-untungan (maysir).',
      bagian: [
        ['1. Siapkan dasarnya dulu', 'Sebelum berinvestasi, pastikan arus kasmu sehat, tidak ada utang konsumtif yang memberatkan, dan dana darurat sudah terkumpul. Investasi memakai uang yang tidak kamu perlukan dalam waktu dekat.'],
        ['2. Kenali jenis instrumennya', 'Reksa dana syariah pasar uang berisiko rendah dan cocok untuk tujuan jangka pendek. Reksa dana syariah pendapatan tetap dan saham berpotensi memberi hasil lebih tinggi, tetapi nilainya lebih naik turun. Sukuk negara ritel adalah surat berharga syariah dari pemerintah untuk perorangan. Saham syariah adalah saham perusahaan yang masuk Daftar Efek Syariah (DES) OJK.'],
        ['3. Cek legalitas', 'Pastikan produk dan aplikasinya berizin dan diawasi OJK. Waspadai tawaran yang menjanjikan hasil pasti dan terlalu tinggi.'],
        ['4. Mulai kecil dan rutin', 'Setor rutin setiap bulan, walau kecil. Usulan alokasi Budget+ menyarankan 10% pendapatan untuk pensiun. Simulasi pensiun membantu melihat perkiraan hasilnya, tetapi hasil investasi tidak pernah pasti.']
      ],
      ingat: [
        ['Dana darurat dulu', 'Baru setelah itu berinvestasi.'],
        ['Pilih yang berizin OJK', 'Hindari janji hasil pasti yang terlalu tinggi.'],
        ['Simulasi hanyalah perkiraan', 'Nilai investasi bisa naik atau turun.']
      ]
    }
  ];
})(window);
