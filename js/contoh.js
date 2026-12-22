/*
 * Budget+ · data contoh
 * Setahun catatan milik Rafa, supaya semua layar bisa dicoba tanpa mengisi dulu. Pemasukan dan pengeluarannya
 * berbeda tiap bulan: pindah kerja, kerja lepas, THR dan Lebaran, biaya kuliah, kurban, dan belanja harian.
 * Semua tanggal dihitung mundur dari hari ini. Angka "acak"-nya memakai benih nama bulan, jadi pada hari yang
 * sama isinya selalu sama.
 *
 * Bulan berjalan juga terisi: gajinya sudah masuk dan dibagi, uangnya sudah disisihkan, dan belanjanya tercatat sampai
 * hari ini, jadi Arus kas, Alokasi, Zakat, dan Ringkasan tidak kosong pada tanggal berapa pun dibuka. Yang sengaja
 * disisakan supaya bisa dicoba: satu jadwal Auto Catat dan satu setoran tujuan yang jatuh tanggal hari ini, satu
 * pemasukan yang belum dibagi, dan zakat penghasilan bulan ini.
 *
 * Yang dijaga: saldo dompet tidak pernah minus di tengah jalan, zakat bulan-bulan yang sudah lewat lunas, dan setoran
 * Motor dan Liburan pas dengan ruang menabungnya.
 */
(function () {
  'use strict';

  var BP = window.BP, H = BP.H, PAR = BP.PAR;
  var ZI = PAR.kategori.zakatInfak;

  /* Nominal di seluruh berkas ini ditulis dalam ribuan rupiah (4350 = Rp4.350.000).
     Dompet: t = Tunai, d = Dompet digital, g = rekening tempat gaji masuk. */

  var GAJI_LAMA = 4800, GAJI = 8000, PINDAH_KERJA = 6; // gaji baru sejak enam bulan lalu
  var MULAI_CICILAN = 5;
  // Acara musiman tidak masuk ke tiga bulan terakhir, supaya rata-rata tiga bulan (dana darurat, ruang menabung) wajar.
  var ACARA_SAMPAI = 4;

  // Dua belas bulan lengkap sebelum bulan ini, dari yang paling lama.
  // rutin: pengeluaran biasa sebulan (tagihan, makan, belanja) di luar zakat, infak, dan acara musiman.
  // lain: pemasukan selain gaji. sisih: yang dipindah ke dompet tabungan. khusus: belanja yang hanya ada di bulan itu.
  var SETAHUN = [
    { rutin: 4480, infak: 50, listrik: 312, sisih: { laptop: 400 }, lain: [[25, 'Gaji', 'Uang lembur', 150]],
      khusus: [[13, 'Belanja', 'Jaket', 325, 'g'], [19, 'Transportasi', 'Servis motor', 240, 't'], [22, 'Belanja', 'Perlengkapan rumah', 310, 'g']] },
    { rutin: 4915, infak: 50, listrik: 298, sisih: { laptop: 500 }, lain: [[16, 'Usaha', 'Desain poster acara', 650]],
      khusus: [[9, 'Lainnya', 'Kado ulang tahun Ibu', 300, 'd'], [17, 'Belanja', 'Sepatu kerja', 420, 'g'], [21, 'Kesehatan', 'Periksa gigi', 375, 'g'], [24, 'Makanan', 'Makan keluarga', 285, 'g']] },
    { rutin: 4290, infak: 100, listrik: 325, sisih: { laptop: 400 },
      khusus: [[14, 'Belanja', 'Kemeja', 235, 'g'], [18, 'Kesehatan', 'Obat flu', 68, 't'], [23, 'Belanja', 'Bantal dan seprai', 340, 'g']] },
    { rutin: 4525, infak: 50, listrik: 341, sisih: { laptop: 600, darurat: 50 }, lain: [[19, 'Usaha', 'Foto produk teman', 400]],
      khusus: [[6, 'Lainnya', 'Buku kuliah', 210, 'd'], [11, 'Transportasi', 'Ganti ban motor', 410, 't'], [27, 'Belanja', 'Perlengkapan rumah', 285, 'g']] },
    { rutin: 4420, infak: 50, listrik: 356, sisih: { laptop: 600, darurat: 50, libur: 150 }, lain: [[11, 'Lainnya', 'Jual sepeda lama', 500]],
      khusus: [[8, 'Kesehatan', 'Vitamin', 95, 'd'], [18, 'Lainnya', 'Kado pernikahan teman', 250, 't'], [21, 'Belanja', 'Helm baru', 365, 'g']] },
    { rutin: 4790, infak: 100, listrik: 338, sisih: { laptop: 900, darurat: 100, libur: 150 }, lain: [[17, 'Usaha', 'Desain kemasan', 1250]],
      khusus: [[14, 'Kesehatan', 'Kacamata baru', 850, 'g'], [23, 'Belanja', 'Tas kerja', 345, 'g']] },
    { rutin: 5815, infak: 100, listrik: 362, sisih: { laptop: 2200, darurat: 100, libur: 150 }, lain: [[25, 'Gaji', 'Uang lembur', 350]],
      khusus: [[4, 'Belanja', 'Baju kerja', 560, 'g'], [6, 'Makanan', 'Syukuran kerja baru', 420, 'g'], [13, 'Belanja', 'Jam tangan', 325, 'g'], [20, 'Lainnya', 'Tiket konser', 650, 'd']] },
    { rutin: 6190, infak: 50, listrik: 347, sisih: { laptop: 2400, darurat: 100, libur: 150, invest: 50 }, lain: [[15, 'Usaha', 'Edit video', 950]],
      khusus: [[10, 'Transportasi', 'Tiket kereta ke Bandung', 260, 'd'], [11, 'Lainnya', 'Akhir pekan di Bandung', 890, 'g'], [16, 'Belanja', 'Sepatu lari', 460, 'g'], [26, 'Makanan', 'Makan keluarga', 275, 'd']] },
    { rutin: 6465, infak: 100, listrik: 371, sisih: { darurat: 200, motor: 1000, libur: 200, invest: 100 },
      khusus: [[7, 'Transportasi', 'Servis besar motor', 520, 't'], [15, 'Lainnya', 'Kado lahiran', 200, 'd'], [21, 'Belanja', 'Tas laptop', 285, 'g'], [23, 'Belanja', 'Meja dan kursi kerja', 1150, 'g'], [28, 'Belanja', 'Lampu dan karpet kamar', 310, 'g']] },
    { rutin: 5000, infak: 200, listrik: 333, sisih: { darurat: 750, motor: 1500, libur: 400, invest: 250 }, lain: [[25, 'Gaji', 'Uang lembur', 250]],
      khusus: [[9, 'Tagihan', 'Pajak motor', 265, 'g'], [14, 'Lainnya', 'Kado ulang tahun teman', 180, 'd'], [20, 'Belanja', 'Rak buku', 240, 'g']] },
    { rutin: 4300, infak: 150, listrik: 352, sisih: { darurat: 1200, motor: 1000, libur: 300, invest: 800 }, lain: [[17, 'Usaha', 'Desain undangan', 900]],
      khusus: [[7, 'Belanja', 'Jas hujan', 165, 't'], [24, 'Belanja', 'Perlengkapan rumah', 245, 'g']] },
    { rutin: 4685, infak: 150, listrik: 350, sisih: { darurat: 1200, motor: 1000, libur: 300, invest: 800 }, lain: [[24, 'Gaji', 'Uang lembur', 400]],
      khusus: [[8, 'Belanja', 'Pakaian', 280, 'g'], [21, 'Belanja', 'Perlengkapan rumah', 195, 'g'], [22, 'Makanan', 'Makan bersama', 115, 't']] }
  ];

  // Bulan berjalan: rencana sebulan penuh, yang dicatat hanya sampai hari ini.
  var BULAN_INI = { rutin: 4560, infak: 100, listrik: 345, sisih: { darurat: 1200, motor: 1000, invest: 800 },
    khusus: [[1, 'Makanan', 'Makan keluarga', 165, 'd'], [1, 'Transportasi', 'Parkir dan tol', 45, 't'], [8, 'Belanja', 'Pakaian', 280, 'g'],
      [14, 'Kesehatan', 'Vitamin', 95, 'd'], [19, 'Belanja', 'Perlengkapan rumah', 215, 'g']] };

  // [catatan, nominal paling kecil, nominal paling besar]
  var SEHARI = [['Nasi padang', 24, 35], ['Ayam geprek', 18, 26], ['Soto ayam', 17, 24], ['Warteg', 15, 23], ['Mi ayam', 16, 24], ['Bakso', 18, 28],
    ['Gado-gado', 17, 24], ['Kopi dan roti', 28, 45], ['Kopi susu', 18, 29], ['Nasi goreng', 18, 28], ['Pecel lele', 20, 29], ['Sate ayam', 25, 38]];
  var AKHIR_PEKAN = [['Makanan', 'Makan malam', 48, 85], ['Lainnya', 'Nonton bioskop', 50, 65], ['Makanan', 'Kafe bersama teman', 45, 78], ['Makanan', 'Martabak', 35, 60], ['Lainnya', 'Futsal', 35, 50]];
  var BENSIN = [85, 100, 120, 130, 150];

  function duaAngka(n) { return (n < 10 ? '0' : '') + n; }
  function hariPekan(tgl) { var p = tgl.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay(); }

  // Pengacak berbenih (mulberry32): benih yang sama menghasilkan urutan yang sama.
  function pengacak(benih) {
    var s = 2166136261;
    for (var i = 0; i < benih.length; i++) s = Math.imul(s ^ benih.charCodeAt(i), 16777619);
    function acak() {
      s = (s + 0x6D2B79F5) | 0;
      var x = Math.imul(s ^ (s >>> 15), 1 | s);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    }
    return {
      antara: function (a, b) { return a + Math.floor(acak() * (b - a + 1)); },
      pilih: function (daftar) { return daftar[Math.floor(acak() * daftar.length)]; },
      peluang: function (p) { return acak() < p; }
    };
  }

  // Tanggal Masehi untuk satu tanggal Hijriah, yang pertama sejak "mulai".
  function hijriahSejak(mulai, bulan, hari) {
    var h = H.hijriah(mulai);
    return H.cariTanggalHijriah(h.m > bulan || (h.m === bulan && h.d > hari) ? h.y + 1 : h.y, bulan, hari, mulai);
  }

  // Acara musiman di antara dua tanggal: { tanggal, jenis, kategori, catatan, nominal, dompet }.
  function acaraMusiman(dari, sampai, gajiPada) {
    var hasil = [];
    function kumpulan(daftar) {
      // Satu acara masuk utuh atau tidak sama sekali, supaya THR tidak muncul tanpa belanja Lebarannya.
      if (daftar.every(function (x) { return x.tanggal >= dari && x.tanggal <= sampai; })) hasil = hasil.concat(daftar);
    }
    function m(tanggal, kategori, catatan, nominal) { return { tanggal: tanggal, jenis: 'masuk', kategori: kategori, catatan: catatan, nominal: nominal, dompet: 'g' }; }
    function k(tanggal, kategori, catatan, nominal, dompet) { return { tanggal: tanggal, jenis: 'keluar', kategori: kategori, catatan: catatan, nominal: nominal, dompet: dompet || 'g' }; }

    for (var b = dari.slice(0, 7); b <= sampai.slice(0, 7); b = H.tambahBulan(b, 1)) {
      var bln = Number(b.slice(5));
      if (bln === 2 || bln === 8) kumpulan([m(b + '-08', 'Usaha', 'Proyek situs toko', 1500), k(b + '-12', 'Tagihan', 'UKT semester ' + (bln === 2 ? 'genap' : 'gasal'), 2500)]);
      if (bln === 12) {
        kumpulan([m(b + '-23', 'Bonus/THR', 'Bonus akhir tahun', 1500), k(b + '-24', 'Transportasi', 'Tiket liburan akhir tahun', 680),
          k(b + '-27', 'Lainnya', 'Penginapan', 620), k(b + '-30', 'Belanja', 'Oleh-oleh', 240)]);
      }
    }
    for (var id = hijriahSejak(dari, 10, 1); id && id <= sampai; id = hijriahSejak(H.tambahHari(id, 30), 10, 1)) {
      var h = function (n) { return H.tambahHari(id, n); }, thr = gajiPada(h(-14));
      kumpulan([
        m(h(-14), 'Bonus/THR', 'THR', thr), k(h(-13), 'Transportasi', 'Tiket mudik pulang pergi', 1150), k(h(-12), 'Makanan', 'Buka bersama teman kantor', 110, 'd'),
        k(h(-9), 'Belanja', 'Baju Lebaran', 650), k(h(-8), 'Belanja', 'Kue dan bingkisan Lebaran', 540),
        k(h(-5), 'Makanan', 'Buka bersama teman kuliah', 95, 'd'),
        Object.assign(k(h(-3), ZI, 'Zakat fitrah', PAR.zakat.fitrahPerJiwa / 1000), { fitrah: H.hijriah(id).y }),
        k(h(-2), ZI, 'Infak Ramadan', 200), k(h(-1), 'Lainnya', 'Untuk orang tua', thr - 4200), k(id, 'Lainnya', 'Angpau keponakan', 900, 't'),
        k(h(4), 'Belanja', 'Oleh-oleh', 350)
      ]);
    }
    for (var ia = hijriahSejak(dari, 12, 10); ia && ia <= H.tambahHari(sampai, 14); ia = hijriahSejak(H.tambahHari(ia, 30), 12, 10)) {
      kumpulan([m(H.tambahHari(ia, -18), 'Usaha', 'Ilustrasi buku anak', 1000), k(H.tambahHari(ia, -12), ZI, 'Patungan sapi kurban', 2250)]);
    }
    return hasil;
  }

  // Pengeluaran biasa satu bulan: [hari, kategori, catatan, nominal, dompet]. Jumlahnya tepat r.rutin.
  // hariMusik: tanggal jadwal langganan musik. Di bulan berjalan langganannya masih menunggu konfirmasi, jadi tidak ditulis.
  function pengeluaranBiasa(b, r, mundur, hariMusik) {
    var acak = pengacak('Rafa ' + b), isi = [], akhir = H.jumlahHariBulan(b), sabtuMinggu = [], jumat = [];
    function tambah(hari, kategori, catatan, nominal, dompet) { isi.push([hari, kategori, catatan, nominal, dompet]); }
    tambah(3, 'Lainnya', 'Kirim ke orang tua', mundur > PINDAH_KERJA ? 300 : 500, 'g');
    tambah(5, 'Tagihan', 'Listrik', r.listrik, 'g');
    tambah(10, 'Tagihan', 'Internet', mundur > PINDAH_KERJA ? 275 : 300, 'g');
    if (mundur <= MULAI_CICILAN) tambah(1, PAR.kategori.cicilan, 'Cicilan paylater', 450, 'g');
    if (mundur) tambah(hariMusik, 'Lainnya', 'Langganan musik', 55, 'd');
    tambah(acak.antara(23, 26), 'Lainnya', 'Pulsa dan paket data', acak.pilih([85, 90, 100, 105]), 'd');
    tambah(acak.antara(8, 20), 'Belanja', 'Galon dan gas', acak.antara(62, 78), 't');
    [acak.antara(3, 6), acak.antara(13, 16), acak.antara(23, 26)].forEach(function (hari) { tambah(hari, 'Transportasi', 'Bensin', acak.pilih(BENSIN), 't'); });
    for (var hari = 2; hari <= akhir; hari++) {
      var w = hariPekan(b + '-' + duaAngka(hari));
      if (w === 5) jumat.push(hari);
      if (w === 0 || w === 6) {
        sabtuMinggu.push(hari);
        if (acak.peluang(0.38)) { var a = acak.pilih(AKHIR_PEKAN); tambah(hari, a[0], a[1], acak.antara(a[2], a[3]), acak.peluang(0.5) ? 't' : 'd'); }
      } else if (acak.peluang(mundur ? 0.5 : 0.75)) { // bulan berjalan paling sering dilihat, jadi catatannya lebih rapat
        var s = acak.pilih(SEHARI);
        tambah(hari, 'Makanan', s[0], acak.antara(s[1], s[2]), acak.peluang(0.6) ? 't' : 'd');
      } else if (acak.peluang(0.12)) tambah(hari, 'Transportasi', 'Ojek online', acak.antara(14, 32), 'd');
    }
    tambah(acak.pilih(sabtuMinggu), 'Lainnya', 'Potong rambut', acak.pilih([35, 40, 45]), 't');
    r.khusus.forEach(function (x) { tambah(x[0], x[1], x[2], x[3], x[4]); });
    // Belanja dapur empat akhir pekan menutup sisanya, jadi total sebulan pas.
    var sisa = r.rutin - isi.reduce(function (n, x) { return n + x[3]; }, 0), mulai = sabtuMinggu[0] === 2 && sabtuMinggu.length > 8 ? 1 : 0;
    for (var i = 0; i < 4; i++) {
      var bagian = i === 3 ? sisa : Math.round(sisa / (4 - i) * acak.antara(86, 114) / 500) * 5;
      sisa -= bagian;
      tambah(sabtuMinggu[mulai + i * 2], 'Makanan', 'Belanja dapur', bagian, i === 3 ? 'd' : 'g');
    }
    // Infak Jumat Rp50.000 sekali jalan.
    for (var j = 0; j < r.infak / 50; j++) isi.push([jumat[j], ZI, 'Infak Jumat', 50, 'g']);
    return isi;
  }

  BP.isiContoh = function () {
    var d = BP.dataAwal(), uid = BP.uid;
    var kini = BP.hariIni(), bIni = kini.slice(0, 7), hariKe = Number(kini.slice(8, 10));
    function bulanLalu(n) { return H.tambahBulan(bIni, -n); }
    var hariLibur = Math.min(28, hariKe); // tanggal setor tujuan paling lambat 28
    var awal = bulanLalu(12) + '-01', kerjaBaru = bulanLalu(PINDAH_KERJA) + '-01', robo = bulanLalu(2) + '-01', bLalu = bulanLalu(1);
    d.profil = { nama: 'Rafa', usia: 22, usiaPensiun: 55, status: 'lajang', anggotaKeluarga: 1, selesai: true };
    d.pengaturan.pahamData = true;
    d.pengaturan.contoh = true;

    /* ----- Dompet. Saldo awalnya dihitung di bagian akhir. ----- */
    var urutDompet = 0;
    function dompet(nama, namaIkon, warna, bukuKas, dibuat, arsip) {
      var w = { id: uid(), nama: nama, ikon: namaIkon, warna: warna, bukuKas: bukuKas, saldoAwal: 0, dibuat: dibuat, arsip: arsip || null, dihapus: null, urut: urutDompet++ };
      d.dompet.push(w);
      return w;
    }
    d.dompet = [];
    var wTunai = dompet('Tunai', 'tunai', 'hijau', true, awal);
    var wGaji = dompet('Rekening gaji', 'bank', 'biru', true, kerjaBaru);
    var wDigital = dompet('Dompet digital', 'ponsel', 'ungu', true, awal);
    var tabungan = {
      darurat: dompet('Dana darurat', 'celengan', 'oranye', false, bulanLalu(9) + '-01'),
      motor: dompet('Tabungan motor', 'motor', 'merah-muda', false, bulanLalu(4) + '-01'),
      libur: dompet('Tabungan liburan', 'pesawat', 'kuning', false, bulanLalu(8) + '-01'),
      invest: dompet('Investasi', 'grafik', 'hijau', false, bulanLalu(5) + '-01')
    };
    var wLama = dompet('Rekening lama', 'bank', 'abu', true, awal, bLalu + '-02');
    var beliLaptop = bulanLalu(4) + '-20';
    tabungan.laptop = dompet('Tabungan laptop', 'gawai', 'abu', false, awal, H.tambahHari(beliLaptop, 1));
    d.danaDarurat.dompetId = tabungan.darurat.id;
    d.pengaturan.dompetTerakhir = wTunai.id;

    /* ----- Tujuan dan jadwal ----- */
    function tujuan(nama, target, w, setoran, hariSetor, otomatis, dibuat) {
      var g = { id: uid(), nama: nama, target: target, dompetId: w.id, setoran: setoran, hariSetor: hariSetor, kenaikan: 0, mode: 'setoran', bulanTarget: null,
        otomatis: otomatis, dariDompetId: otomatis ? wGaji.id : null, dilewati: [], status: 'berjalan', selesai: null, terkumpulSelesai: null, dibuat: dibuat, targetSejak: dibuat };
      d.tujuan.push(g);
      return g;
    }
    var gTabungan = {
      motor: tujuan('Motor', 18000000, tabungan.motor, 1000000, 2, true, robo),
      libur: tujuan('Liburan ke Rinjani', 3000000, tabungan.libur, 300000, hariLibur, true, robo),
      laptop: Object.assign(tujuan('Laptop kuliah', 8000000, tabungan.laptop, 1000000, 3, false, awal), { status: 'tercapai', selesai: beliLaptop, terkumpulSelesai: 8000000 })
    };
    function jadwal(nama, jenis, nominal, kategori, hari, mulai, w, ingatkan) {
      var j = { id: uid(), nama: nama, jenis: jenis, nominal: nominal, kategori: kategori, hari: hari, mulai: mulai, aktif: true, ingatkan: !!ingatkan, dompetId: w.id };
      d.jadwal.push(j);
      return j;
    }
    var JADWAL = {
      'Gaji bulanan': jadwal('Gaji', 'masuk', GAJI * 1000, 'Gaji', 1, kerjaBaru, wGaji),
      'Cicilan paylater': jadwal('Cicilan paylater', 'keluar', 450000, PAR.kategori.cicilan, 1, bulanLalu(MULAI_CICILAN) + '-01', wGaji, true),
      'Listrik': jadwal('Listrik', 'keluar', 350000, 'Tagihan', 5, kerjaBaru, wGaji),
      'Internet': jadwal('Internet', 'keluar', 300000, 'Tagihan', 10, kerjaBaru, wGaji),
      'Langganan musik': jadwal('Langganan musik', 'keluar', 55000, 'Lainnya', hariKe, kerjaBaru, wDigital)
    };

    /* ----- Mencatat ----- */
    function t(jenis, nominal, kategori, tanggal, catatan, w) {
      var j = JADWAL[catatan] && tanggal >= JADWAL[catatan].mulai ? JADWAL[catatan] : null;
      var o = { id: uid(), jenis: jenis, nominal: Math.round(nominal * 1000), kategori: kategori, tanggal: tanggal, catatan: catatan, sumber: j ? 'auto' : 'manual',
        jadwalId: j ? j.id : null, splitId: null, zakatId: null, dompetId: w.id, dibuat: 0 };
      d.transaksi.push(o);
      if (j) d.konfirmasi[j.id + '|' + tanggal.slice(0, 7)] = { status: 'dikonfirmasi', trxId: o.id };
      return o;
    }
    function pindah(dari, ke, nominal, tanggal, catatan, g) {
      var p = { id: uid(), dari: dari.id, ke: ke.id, nominal: Math.round(nominal * 1000), tanggal: tanggal, catatan: catatan, tujuanId: g ? g.id : null, dibuat: 0 };
      d.pindah.push(p);
      return p;
    }
    // Zakat yang ditandai dibayar: catatan pengeluaran dan riwayat zakatnya saling tertaut.
    function zakat(jenis, periode, label, nominal, tanggal, kanal, w) {
      var o = t('keluar', nominal, ZI, tanggal, label, w);
      o.zakatId = uid();
      d.zakat.riwayat.push({ id: o.zakatId, jenis: jenis, periode: periode, label: label, nominal: o.nominal, tanggal: tanggal, kanal: kanal, catatan: '', trxId: o.id });
    }
    function gajiPada(tanggal) { return tanggal < kerjaBaru ? GAJI_LAMA : GAJI; }
    function rekeningPada(tanggal) { return tanggal < kerjaBaru ? wLama : wGaji; }

    /* ----- Dua belas bulan yang sudah lewat, lalu bulan berjalan (mundur = 0) sampai hari ini ----- */
    var acara = acaraMusiman(awal, H.tanggalDalamBulan(bulanLalu(ACARA_SAMPAI), 31), gajiPada);
    var SISIH = { darurat: [2, 'Setoran dana darurat'], invest: [2, 'Setoran pensiun'], motor: [2, 'Setoran Motor'], laptop: [3, 'Setoran Laptop kuliah'], libur: [hariLibur, 'Setoran Liburan ke Rinjani'] };
    var kas = { t: 0, d: 0 }; // lebih dari penarikan bulan sebelumnya
    var berjalan = Object.assign({ lain: [[Math.max(1, hariKe - 1), 'Usaha', 'Desain kalender', 750]] }, BULAN_INI);
    SETAHUN.concat([berjalan]).forEach(function (r, i) {
      var mundur = 12 - i, b = bulanLalu(mundur), akhir = b + '-31', wg = rekeningPada(b + '-01');
      function tg(hari) { return H.tanggalDalamBulan(b, hari); }
      function letak(x) { return x === 't' ? wTunai : x === 'd' ? wDigital : wg; }
      // Pemasukan, lalu zakat penghasilannya sehari sesudah pemasukan terakhir bila total sebulan mencapai nisab.
      var masuk = [t('masuk', gajiPada(tg(1)), 'Gaji', tg(1), 'Gaji bulanan', wg)];
      (r.lain || []).forEach(function (x) { masuk.push(t('masuk', x[3], x[1], tg(x[0]), x[2], wg)); });
      var acaraBulan = acara.filter(function (x) { return x.tanggal >= b && x.tanggal <= akhir; });
      acaraBulan.forEach(function (x) { if (x.jenis === 'masuk') masuk.push(t('masuk', x.nominal, x.kategori, x.tanggal, x.catatan, wg)); });
      var total = masuk.reduce(function (n, x) { return n + x.nominal; }, 0), z = H.zakatPenghasilanBulan(total, b);
      var masukTerakhir = masuk.map(function (x) { return x.tanggal; }).sort().pop();
      if (z.wajib && mundur) zakat('penghasilan', b, 'Zakat penghasilan ' + H.namaBulan(b), z.zakat / 1000, tg(Number(masukTerakhir.slice(8)) + 1), 'BAZNAS', wg);
      // Robo budgeting dipakai sejak pindah kerja: tiap pemasukan sudah dibagi ke empat pos. Bulan ini baru gajinya.
      if (mundur <= PINDAH_KERJA) {
        (mundur ? masuk : masuk.slice(0, 1)).forEach(function (x) {
          d.alokasi.push({ id: uid(), trxId: x.id, pendapatan: x.nominal, persen: { kebutuhan: 0.7, danaDarurat: 0.15, pensiun: 0.1, zakatInfak: 0.05 }, disetujui: x.tanggal });
        });
      }
      Object.keys(r.sisih).forEach(function (kunci) {
        pindah(wg, tabungan[kunci], r.sisih[kunci], tg(mundur ? SISIH[kunci][0] : Math.min(SISIH[kunci][0], hariKe)), SISIH[kunci][1], gTabungan[kunci]);
      });
      // Pengeluaran
      var pakai = { t: [0, 0], d: [0, 0] }; // yang dibayar dari Tunai dan Dompet digital: sebelum dan sejak tanggal 16
      function keluar(tanggal, kategori, catatan, nominal, letakDompet) {
        if (pakai[letakDompet]) pakai[letakDompet][tanggal.slice(8) < '16' ? 0 : 1] += nominal;
        return t('keluar', nominal, kategori, tanggal, catatan, letak(letakDompet));
      }
      pengeluaranBiasa(b, r, mundur, hariKe).forEach(function (x) {
        if (tg(x[0]) > kini) return;
        var o = keluar(tg(x[0]), x[1], x[2], x[3], x[4]);
        if (x[2] === 'Makan bersama') bagiTagihan(o);
      });
      acaraBulan.forEach(function (x) {
        if (x.jenis === 'masuk') return;
        if (x.fitrah) zakat('fitrah', 'fitrah-' + x.fitrah, 'Zakat fitrah ' + x.fitrah + ' H (1 jiwa)', x.nominal, x.tanggal, PAR.zakat.kanal[2], wg);
        else keluar(x.tanggal, x.kategori, x.catatan, x.nominal, x.dompet);
      });
      if (mundur === 4) t('keluar', 8000, 'Belanja', beliLaptop, 'Beli laptop', tabungan.laptop);
      // Tarik tunai dua kali sebulan dan isi saldo sekali, kelipatan Rp50.000, sebanyak yang dipakai.
      function tarik(perlu) { return Math.max(0, Math.ceil(perlu / 50) * 50); }
      var t1 = tarik(pakai.t[0] - kas.t), t2 = tarik(pakai.t[0] + pakai.t[1] - kas.t - t1), v = tarik(pakai.d[0] + pakai.d[1] - kas.d);
      if (t1) pindah(wg, wTunai, t1, tg(1), 'Tarik tunai');
      if (t2) pindah(wg, wTunai, t2, tg(16), 'Tarik tunai');
      if (v) pindah(wg, wDigital, v, tg(1), 'Isi saldo');
      kas.t += t1 + t2 - pakai.t[0] - pakai.t[1];
      kas.d += v - pakai.d[0] - pakai.d[1];
    });
    function bagiTagihan(o) {
      function teman(nama, lunas) { return { id: uid(), nama: nama, bagian: 115000, lunas: lunas, tanggalLunas: lunas ? o.tanggal : null }; }
      var sb = { id: uid(), judul: 'Makan bersama', tanggal: o.tanggal, subtotal: 400000, pajak: 40000, layanan: 20000, total: 460000, cara: 'rata', bagianSaya: 115000, kategori: 'Makanan', trxId: o.id,
        teman: [teman('Dika', true), teman('Sari', false), teman('Bima', false)] };
      o.splitId = sb.id;
      o.sumber = 'split';
      d.splitBill.push(sb);
    }

    /* ----- Saldo awal: saldo yang diinginkan dikurangi semua arus. Tunai dan Dompet digital dipatok hari ini, Rekening gaji
       di akhir bulan lalu. Rekening lama dikosongkan saat pindah kerja. ----- */
    function saldoPada(w, tanggal) {
      var s = w.saldoAwal;
      d.transaksi.forEach(function (x) { if (x.dompetId === w.id && x.tanggal <= tanggal) s += x.jenis === 'masuk' ? x.nominal : -x.nominal; });
      d.pindah.forEach(function (x) { if (x.tanggal <= tanggal) s += x.ke === w.id ? x.nominal : x.dari === w.id ? -x.nominal : 0; });
      return s;
    }
    pindah(wLama, wGaji, Math.max(0, 1150 - saldoPada(wGaji, bLalu + '-31') / 1000), kerjaBaru, 'Pindahan dari rekening lama');
    [[wTunai, 250000], [wDigital, 300000], [wLama, 0]].forEach(function (x) { x[0].saldoAwal = Math.max(0, x[1] - saldoPada(x[0], kini)); });

    // Urutan dicatat mengikuti tanggalnya, dan tidak ada yang tercatat sesudah saat ini.
    var semua = d.pindah.concat(d.transaksi).sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : 0; });
    semua.forEach(function (x, i) { x.dibuat = Date.now() - semua.length + i; });

    // Total semua dompet dicatat tiap tiga bulan untuk zakat simpanan.
    [10, 7, 4, 1].forEach(function (n) {
      var tanggal = bulanLalu(n) + '-28';
      d.zakat.simpanan.push({ id: uid(), tanggal: tanggal, saldo: d.dompet.reduce(function (a, w) { return a + saldoPada(w, tanggal); }, 0), catatan: 'Total semua dompet' });
    });
    d.pensiun = { setoran: 800000, target: 500000000, imbal: null, dompetId: tabungan.invest.id };
    d.academy.dibaca = ['arus-kas'];
    BP.data = d;
    BP.simpan();
  };
})();
