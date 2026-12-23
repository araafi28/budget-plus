/*
 * Budget+ · halaman Tren keuangan
 * Sisa pemasukan 3, 6, atau 12 bulan, arahnya, total semua dompet, dan kalender pengeluaran.
 * Tidak ada yang perlu diisi: semuanya dihitung dari catatan yang sudah ada (bagian "Tren beberapa bulan" di hitung.js).
 * Bulan dan hari yang dipilih disimpan di alamat, misalnya #/tren?rentang=6&bulan=2026-12&hari=2026-12-17.
 */
(function () {
  'use strict';

  var BP = window.BP, H = BP.H, ikon = BP.ikon, ui = BP.ui, esc = BP.esc;
  var rp = H.formatRupiah;
  var RENTANG = [3, 6, 12];
  var NAMA_HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  var pilihan = {};          // { rentang, bulan, hari } yang sedang tampil
  var jangkar = null;        // tombol yang baru diketuk: tetap di tempatnya dan tetap memegang fokus sesudah isinya berganti
  var tempatKembali = null;  // posisi gulir saat catatan dibuka dari kalender, dipakai lagi saat kembali
  var tabelTerbuka = false;

  function dataTren() {
    var d = BP.data;
    return { transaksi: d.transaksi, pindah: d.pindah, penyesuaian: d.penyesuaian, bukuKas: BP.petaBukuKas() };
  }
  // "Desember", atau "Desember 2025" bila bukan tahun ini.
  function namaBulan(b) { return b.slice(0, 4) === BP.bulanIni().slice(0, 4) ? H.namaBulanSaja(b) : H.namaBulan(b); }
  function pendek(b) { return H.BULAN_PENDEK[Number(b.slice(5, 7)) - 1]; }
  function singkat(n) { return H.formatRingkas(n).replace('Rp', ''); }
  // "Kamis, 17 Des"
  function namaHari(t) { return H.formatTanggal(t, 'panjang').replace(/ \d{4}$/, ''); }
  // Untuk kalimat "sekitar": dua angka penting saja, 255.625 menjadi Rp260 rb.
  function kira(n) {
    var pangkat = Math.pow(10, Math.max(0, String(Math.abs(Math.round(n))).length - 2));
    return H.formatRingkas(Math.round(n / pangkat) * pangkat);
  }
  function lebihKurang(selisih) { return rp(Math.abs(selisih)) + (selisih > 0 ? ' lebih banyak' : ' lebih sedikit'); }
  function alamat(p) {
    return '#/tren?rentang=' + p.rentang + (p.bulan && p.bulan !== BP.bulanIni() ? '&bulan=' + p.bulan : '') + (p.hari ? '&hari=' + p.hari : '');
  }

  /* ================= Bagian grafik ================= */

  function garisBantu(skala) {
    return '<div class="garis-tren" aria-hidden="true">' + skala.nilai.map(function (v) {
      return '<span' + (v ? '' : ' class="nol"') + ' style="bottom:' + persen(v - skala.min, skala) + '"><b>' + (v ? singkat(v) : '0') + '</b></span>';
    }).join('') + '</div>';
  }
  function persen(n, skala) { return (n / (skala.maks - skala.min) * 100).toFixed(2) + '%'; }

  // Nama bulan di bawah grafik. Tahunnya ikut tertulis bila rentangnya melewati pergantian tahun.
  // Pada 12 bulan di HP, sebagian nama disembunyikan supaya tidak berdempetan. Bulan yang dipilih selalu tampil,
  // dan tahun yang ikut tersembunyi pindah ke bulan di sebelahnya (.tahun-hp).
  function labelBulan(o, i) {
    var beda = o.tren[0].bulan.slice(0, 4) !== o.bIni.slice(0, 4);
    function jarang(j) { return o.rentang === 12 && j % 2 !== o.tren.indexOf(o.x) % 2; }
    function berganti(j) { return beda && j >= 0 && (j === 0 || o.tren[j].bulan.slice(5) === '01'); }
    var tahun = o.tren[i].bulan.slice(0, 4);
    return '<span class="nama-bulan' + (jarang(i) ? ' jarang' : '') + '">' + pendek(o.tren[i].bulan) +
      (berganti(i) ? '<small>' + tahun + '</small>' : berganti(i - 1) && jarang(i - 1) ? '<small class="tahun-hp">' + tahun + '</small>' : '') + '</span>';
  }

  // Isi satu kolom dari atas ke bawah. Tingginya sama dengan pemasukan, atau pengeluaran bila melebihi pemasukan.
  // Yang disisihkan melebihi sisa bulan itu (dari saldo bulan sebelumnya) tidak digambar supaya tingginya tetap jujur.
  function isiKolom(x) {
    if (!x.masuk) return x.keluar ? [['keluar', x.keluar]] : [];
    if (x.sisa < 0) return [['lebih', -x.sisa], ['keluar', x.masuk]];
    var sisih = Math.min(Math.max(0, x.sisih - x.ambil), x.sisa);
    return [['sisa', x.sisa - sisih], ['sisih', sisih], ['keluar', x.keluar]].filter(function (b) { return b[1] > 0; });
  }
  function tumpukan(x, tinggi, i) {
    var isi = isiKolom(x);
    return isi.length ? '<span class="tumpukan" style="height:' + tinggi + ';--i:' + i + '">' + isi.map(function (b) { return '<i class="tr-' + b[0] + '" style="flex-grow:' + b[1] + '"></i>'; }).join('') + '</span>' : '';
  }

  // Tombol bulan sebelumnya (arah -1) dan berikutnya (1), di dalam rentang yang sedang tampil.
  function tombolGeser(o, tempat, arah) {
    var t = o.tren[o.tren.indexOf(o.x) + arah], boleh = t && t.ada;
    return '<button type="button" class="tombol-ikon" data-aksi="tren-bulan" data-kontrol="' + tempat + (arah < 0 ? '-mundur' : '-maju') + '"' + (boleh ? ' data-bulan="' + t.bulan + '"' : ' aria-disabled="true"') +
      ' aria-label="Bulan ' + (arah < 0 ? 'sebelumnya' : 'berikutnya') + (boleh ? ', ' + H.namaBulan(t.bulan) : '') + '">' + ikon(arah < 0 ? 'kiri' : 'kanan', 20) + '</button>';
  }
  function baris(warna, label, nilai, kelas) {
    return '<dt>' + (warna ? '<i class="tr-' + warna + '"></i>' : '') + label + '</dt><dd class="angka' + (kelas ? ' ' + kelas : '') + '">' + nilai + '</dd>';
  }

  /* ================= Kartu 1: sisa pemasukan ================= */

  function kalimatBanding(o) {
    var x = o.x, b = H.bulanPembanding(o.d, x.bulan, o.kini), lalu = namaBulan(H.tambahBulan(x.bulan, -1));
    if (!b) return x.bulan === o.awal ? 'Ini bulan pertama yang tercatat.' : 'Tidak ada catatan di ' + lalu + ' untuk dibandingkan.';
    if (b.mulai) return lalu + ' baru dicatat mulai tanggal ' + b.mulai + ', jadi belum bisa dibandingkan.';
    var nama = (b.sampai ? (b.sampai > 1 ? '1–' : '') + b.sampai + ' ' : '') + lalu;
    // Gaji yang masuk lebih awal atau lebih lambat membuat sisanya tidak sebanding, jadi yang dibandingkan pengeluarannya.
    if (x.masuk && b.masuk) return x.sisa === b.sisa ? 'Sama dengan ' + nama + '.' : lebihKurang(x.sisa - b.sisa) + ' dari ' + nama + '.';
    return x.keluar === b.keluar ? 'Pengeluaranmu sama dengan ' + nama + '.' : 'Pengeluaranmu ' + lebihKurang(x.keluar - b.keluar) + ' dari ' + nama + '.';
  }

  // Pemasukan bulan itu belum ada: sisanya belum bisa dihitung. Gaji yang menunggu di Auto Catat langsung ditawarkan.
  function kalimatTanpaPemasukan(o) {
    var berjalan = o.x.bulan === o.bIni, tunda = berjalan ? BP.tertunda().filter(function (k) { return k.jadwal.jenis === 'masuk'; })[0] : null;
    return '<p class="kecil redup">' + (berjalan ? 'Pemasukan ' + namaBulan(o.x.bulan) + ' belum tercatat' : 'Tidak ada pemasukan yang tercatat di ' + namaBulan(o.x.bulan)) + ', jadi sisanya belum bisa dihitung. ' +
      (tunda ? '<a href="#/auto-catat/konfirmasi?k=' + encodeURIComponent(tunda.kunci) + '">Konfirmasi ' + esc(tunda.jadwal.nama) + '</a>' : '<a href="#/catat?jenis=masuk">Catat pemasukan</a>') + '</p>';
  }

  function labelKolom(x) {
    return H.namaBulan(x.bulan) + ': pemasukan ' + rp(x.masuk) + ', pengeluaran ' + rp(x.keluar) +
      (x.sisih ? ', disisihkan ' + rp(x.sisih) : '') + (x.ambil ? ', diambil dari tabungan ' + rp(x.ambil) : '') + ', sisa di buku kas ' + rp(x.sisaBk);
  }

  function kartuSisa(o) {
    var x = o.x, minus = x.masuk > 0 && x.sisa < 0;
    var maks = o.tren.reduce(function (a, t) { return Math.max(a, t.masuk, t.keluar); }, 0), skala = H.skalaRapi(0, maks, 3);
    var adaSisih = o.tren.some(function (t) { return t.sisih || t.ambil; });
    var kolom = o.tren.map(function (t, i) {
      var label = labelBulan(o, i), pilih = t === x;
      if (!t.ada) return '<span class="kolom-tren"><span class="ruang-kolom"></span>' + label + '</span>';
      return '<button type="button" class="kolom-tren" data-aksi="tren-bulan" data-bulan="' + t.bulan + '" data-kontrol="bulan-' + t.bulan + '" aria-pressed="' + pilih + '"' + (pilih ? '' : ' tabindex="-1"') +
        ' aria-label="' + labelKolom(t) + '"><span class="ruang-kolom">' + tumpukan(t, persen(Math.max(t.masuk, t.keluar), skala), i) + '</span>' + label +
        balon(namaBulan(t.bulan) + ': ' + (t.masuk ? 'sisa ' + rp(t.sisa) : 'pengeluaran ' + rp(t.keluar)), i, o.rentang) + '</button>';
    }).join('');
    return '<section class="kartu tumpuk-16" aria-labelledby="judulSisa"><div class="tumpuk-4">' +
        '<h2 class="label redup" id="judulSisa">' + (x.masuk ? 'Sisa pemasukan ' : 'Pengeluaran ') + namaBulan(x.bulan) + (o.sebagian ? ' sampai hari ini' : '') + '</h2>' +
        '<div class="kepala-tren">' + ui.besar(rp(x.masuk ? x.sisa : x.keluar), minus ? 'merah' : '') + '<div class="geser-bulan">' + tombolGeser(o, 'sisa', -1) + tombolGeser(o, 'sisa', 1) + '</div></div>' +
        '<p>' + (minus ? 'Pengeluaran melebihi pemasukan. ' : '') + kalimatBanding(o) + '</p></div>' +
      '<div class="bidang-tren">' + garisBantu(skala) +
        '<div class="deret-tren r-' + o.rentang + '" role="group" aria-label="Pilih bulan" data-panah>' + kolom + '</div></div>' +
      '<dl class="rincian kunci-tren">' +
        (x.masuk ? baris('', 'Pemasukan' + (minus ? '' : ' (tinggi kolom)'), rp(x.masuk)) : '') +
        baris('keluar', 'Pengeluaran', rp(x.keluar)) +
        (minus ? baris('lebih', 'Melebihi pemasukan', rp(-x.sisa)) : '') +
        (adaSisih ? baris('sisih', 'Disisihkan', rp(x.sisih)) : '') +
        (x.ambil ? baris('', 'Diambil dari tabungan', rp(x.ambil, true)) : '') +
        baris('sisa', adaSisih ? 'Sisa di buku kas' : 'Sisa', x.masuk ? rp(x.sisaBk) : 'Belum ada', x.masuk && x.sisaBk < 0 ? 'merah' : '') + '</dl>' +
      (x.masuk ? '' : kalimatTanpaPemasukan(o)) +
      (x.masuk && x.sisih - x.ambil > Math.max(0, x.sisa) ? '<p class="kecil redup">' + (x.sisa > 0 ? 'Sebagian yang' : 'Yang') + ' disisihkan berasal dari saldo bulan sebelumnya.</p>' : '') +
      (o.awal > o.tren[0].bulan ? '<p class="kecil redup">Catatanmu mulai ' + H.formatTanggal(o.tanggalAwal, 'sedang') + '.</p>' : '') +
      '</section>';
  }

  // Keterangan kecil saat kursor berada di atas grafik (komputer). Di HP, mengetuknya sudah menampilkan rinciannya.
  function balon(teks, i, n) {
    return '<span class="balon' + (i < n / 4 ? ' kiri' : i >= n - n / 4 ? ' kanan' : '') + '" aria-hidden="true">' + teks + '</span>';
  }

  /* ================= Kartu 2: arah ================= */

  var ARAH = { naik: ['naik', 'Naik'], turun: ['turun', 'Turun'], stabil: ['datar', 'Stabil'], berubah: ['berubah', 'Naik turun'] };

  // Penyebab arah sisa pemasukan, dari arah pemasukan dan pengeluaran.
  function sebabArah(a) {
    var m = a.masuk.arah, k = a.keluar.arah, naik = a.sisa.arah === 'naik';
    if (naik) {
      if (m === 'naik' && k === 'naik') return ' karena pemasukan naik lebih cepat daripada pengeluaran';
      if (m === 'turun' && k === 'turun') return ' karena pengeluaran turun lebih cepat daripada pemasukan';
      return (m === 'naik' ? ' karena pemasukan naik' : '') + (k === 'turun' ? (m === 'naik' ? ' dan' : ' karena') + ' pengeluaran turun' : '');
    }
    if (m === 'naik' && k === 'naik') return ' karena pengeluaran naik lebih cepat daripada pemasukan';
    if (m === 'turun' && k === 'turun') return ' karena pemasukan turun lebih cepat daripada pengeluaran';
    return (m === 'turun' ? ' karena pemasukan turun' : '') + (k === 'naik' ? (m === 'turun' ? ' dan' : ' karena') + ' pengeluaran naik' : '');
  }
  // Satu kalimat kesimpulan. adaMasuk: false bila tidak satu pun bulannya punya pemasukan, jadi yang dibahas pengeluarannya.
  function kalimatArah(a, adaMasuk) {
    var x = adaMasuk ? a.sisa : a.keluar, nama = adaMasuk ? 'Sisa pemasukanmu' : 'Pengeluaranmu';
    if (x.arah === 'stabil') return nama + ' cukup stabil, sekitar ' + kira(x.rata) + ' tiap bulan.';
    if (x.arah === 'berubah') return nama + ' masih naik turun dari bulan ke bulan.';
    return nama + ' cenderung ' + x.arah + ', sekitar ' + kira(Math.abs(x.perBulan)) + ' tiap bulan' + (adaMasuk ? sebabArah(a) : '') + '.';
  }
  function daftarBulan(bulan) {
    var n = bulan.map(function (b) { return namaBulan(b.bulan); });
    return n.length > 1 ? n[0] + ' sampai ' + n[n.length - 1] : n[0];
  }

  function kartuArah(o) {
    var a = H.arahKeuangan(o.d, o.kini, o.rentang), n = a.bulan.length, adaMasuk = a.masuk.rata > 0;
    var belumSelesai = namaBulan(o.bIni) + ' belum selesai, jadi belum dihitung.';
    if (!n) {
      return '<section class="kartu tumpuk-8" aria-labelledby="judulArah"><h2 id="judulArah">Arah keuanganmu</h2>' +
        '<p class="redup">Naik atau turunnya terbaca setelah ada 3 bulan penuh. ' + belumSelesai + '</p></section>';
    }
    // Warna pil hanya untuk yang perlu diperhatikan. Pengeluaran yang naik bersama pemasukan belum tentu masalah.
    function nada(kunci, arah) {
      if (arah === 'stabil' || arah === 'berubah') return 'netral';
      if (kunci === 'keluar') return arah === 'turun' ? '' : a.masuk.arah === 'naik' ? 'netral' : 'emas';
      return arah === 'naik' ? '' : 'emas';
    }
    function barisArah(kunci, label) {
      var x = a[kunci], r = x.arah && ARAH[x.arah];
      return '<div class="baris-arah"><div class="tumpuk-4"><span>' + label + '</span><strong class="angka' + (x.rata < 0 ? ' merah' : '') + '">' + rp(x.rata) + '</strong></div>' +
        (r ? '<span class="pil ' + nada(kunci, x.arah) + '">' + ikon(r[0], 14) + r[1] + '</span>' : '') + '</div>';
    }
    var urut = a.bulan.slice().sort(function (p, q) { return p.keluar - q.keluar; }), kecil = urut[0], besar = urut[n - 1];
    return '<section class="kartu tumpuk-16" aria-labelledby="judulArah"><div class="tumpuk-4"><h2 id="judulArah">Arah keuanganmu</h2>' +
      '<p>' + (n >= 3 ? kalimatArah(a, adaMasuk) : 'Naik atau turunnya terbaca setelah ada 3 bulan penuh. Sekarang baru ' + n + '.') + '</p></div>' +
      '<div class="daftar-arah"><span class="kecil redup">' + (n > 1 ? 'Rata-rata tiap bulan, ' + daftarBulan(a.bulan) : 'Bulan penuh pertamamu, ' + daftarBulan(a.bulan)) + '</span>' +
        (adaMasuk ? barisArah('masuk', 'Pemasukan') : '') + barisArah('keluar', 'Pengeluaran') + (adaMasuk ? barisArah('sisa', 'Sisa pemasukan') : '') + '</div>' +
      '<p class="kecil redup">' + (n >= 3 && besar.keluar > kecil.keluar ? 'Pengeluaran paling besar di ' + namaBulan(besar.bulan) + ' (' + rp(besar.keluar) + '), paling kecil di ' + namaBulan(kecil.bulan) + ' (' + rp(kecil.keluar) + '). ' : '') +
        belumSelesai + '</p></section>';
  }

  /* ================= Kartu 3: total semua dompet ================= */

  // Belanja langsung dari tabungan (misalnya laptop dari tabungan laptop) menurunkan total, tetapi tidak ada di kolom pengeluaran.
  function belanjaLuar(o) {
    var t = o.d.transaksi.filter(function (x) { return x.jenis === 'keluar' && x.tanggal.slice(0, 7) === o.x.bulan && o.d.bukuKas[x.dompetId] === false; });
    if (!t.length) return '';
    return '<p class="kecil redup">' + (t.length === 1 ? esc(t[0].catatan || t[0].kategori) + ' ' + rp(t[0].nominal) + ' dibayar dari ' + esc(BP.namaDompet(t[0].dompetId))
      : t.length + ' pengeluaran senilai ' + rp(t.reduce(function (a, x) { return a + x.nominal; }, 0)) + ' dibayar dari dompet di luar buku kas') + ', jadi tidak termasuk pengeluaran buku kas.</p>';
  }

  function kartuTotal(o) {
    var x = o.x, n = o.tren.length, ada = o.tren.filter(function (t) { return t.ada; }), mulai = n - ada.length;
    var nilai = ada.map(function (t) { return t.total; }), skala = H.skalaRapi(Math.min.apply(null, nilai), Math.max.apply(null, nilai), 3);
    function xx(i) { return ((i + 0.5) / n * 100).toFixed(2); }
    function yy(v) { return (100 - (v - skala.min) / (skala.maks - skala.min) * 100).toFixed(2); }
    var titik = ada.map(function (t, i) { return xx(mulai + i) + ' ' + yy(t.total); }), dasar = yy(0), ke = o.tren.indexOf(x);
    var gambar = ada.length > 1
      ? '<svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false" aria-hidden="true"><path class="luas" d="M' + xx(mulai) + ' ' + dasar + 'L' + titik.join('L') + 'L' + xx(n - 1) + ' ' + dasar + 'Z"/>' +
        '<path class="garis" d="M' + titik.join('L') + '" vector-effect="non-scaling-stroke"/></svg>' : '';
    var awal = ada[0].total - ada[0].ubahBk - ada[0].ubahLuar, akhir = ada[ada.length - 1].total, geser = x.ubahBk + x.ubahLuar, sesuai = x.ubahBk - x.sisaBk;
    var sejak = x.total === awal ? 'Sama dengan awal ' : (x.total > awal ? 'Naik ' : 'Turun ') + rp(Math.abs(x.total - awal)) + ' sejak awal ';
    // Saldo awal dompet yang dibuat belakangan ikut dihitung sejak titik pertama (lihat trenBulanan).
    var susulan = BP.dompetAda().some(function (w) { return w.saldoAwal && w.dibuat && w.dibuat.slice(0, 7) > ada[0].bulan; });
    return '<section class="kartu tumpuk-16" aria-labelledby="judulTotal"><div class="tumpuk-4"><h2 class="label redup" id="judulTotal">Total semua dompet ' + (x.bulan === o.bIni ? 'hari ini' : 'di akhir ' + namaBulan(x.bulan)) + '</h2>' +
        ui.besar(rp(x.total), x.total < 0 ? 'merah' : '') + '<p>' + sejak + namaBulan(ada[0].bulan) + '.</p></div>' +
      '<div class="bidang-tren" role="img" aria-label="Grafik total semua dompet: ' + rp(ada[0].total) + ' di akhir ' + H.namaBulan(ada[0].bulan) + (ada.length > 1 ? ', ' + rp(akhir) + ' sekarang' : '') + '">' + garisBantu(skala) +
        '<div class="area-tren">' + gambar + '<span class="penunjuk" style="left:' + xx(ke) + '%"><i style="top:' + yy(x.total) + '%"></i></span></div>' +
        '<div class="deret-tren" aria-hidden="true">' + o.tren.map(function (t, i) {
          return '<span class="kolom-tren' + (t === x ? ' aktif' : '') + '"' + (t.ada ? ' data-aksi="tren-bulan" data-bulan="' + t.bulan + '" data-kontrol="total-' + t.bulan + '"' : '') + '><span class="ruang-kolom"></span>' + labelBulan(o, i) +
            (t.ada ? balon(namaBulan(t.bulan) + ': ' + rp(t.total), i, n) : '') + '</span>';
        }).join('') + '</div></div>' +
      '<dl class="rincian kunci-tren">' + baris('', 'Selama ' + namaBulan(x.bulan), rp(geser, true), geser < 0 ? 'merah' : '') +
        (o.adaLuar ? baris('', 'Di buku kas', rp(x.ubahBk, true), x.ubahBk < 0 ? 'merah' : '') + baris('', 'Di luar buku kas', rp(x.ubahLuar, true), x.ubahLuar < 0 ? 'merah' : '') : '') + '</dl>' +
      belanjaLuar(o) + (sesuai ? '<p class="kecil redup">Termasuk penyesuaian saldo ' + rp(sesuai, true) + ' di buku kas.</p>' : '') +
      (susulan ? '<p class="kecil redup">Saldo awal dompet yang baru ditambahkan dihitung sejak awal, jadi garisnya hanya bergerak karena catatanmu.</p>' : '') +
      (ada.length > 1 ? '' : '<p class="kecil redup">Garisnya muncul setelah ada catatan di dua bulan.</p>') + '</section>';
  }

  /* ================= Kartu 4: kalender pengeluaran ================= */

  function kartuKalender(o) {
    var b = o.x.bulan, harian = H.pengeluaranHarian(o.trx), batas = H.batasKalender(harian, o.kini);
    var n = H.jumlahHariBulan(b), mulai = new Date(b + '-01T00:00:00Z').getUTCDay(), kisi = '', besar = null, kosong = 0, i, t;
    function tingkat(v) { return !v ? 0 : v < batas[0] ? 1 : v < batas[1] ? 2 : v < batas[2] ? 3 : 4; }
    for (i = 1; i <= n; i++) {
      t = H.tanggalDalamBulan(b, i);
      if (t > o.kini || t < o.tanggalAwal) continue;
      if (!harian[t]) kosong++;
      else if (!besar || harian[t] > harian[besar]) besar = t;
    }
    // Perhentian tombol Tab di kisi ini. Harinya harus yang bisa diketuk.
    var fokus = o.hari || besar || (b === o.bIni ? o.kini : o.tanggalAwal > b + '-01' ? o.tanggalAwal : b + '-01');
    for (i = 1; i <= n; i++) {
      t = H.tanggalDalamBulan(b, i);
      var v = harian[t] || 0, luar = t > o.kini || t < o.tanggalAwal; // belum terjadi, atau sebelum catatan pertama
      kisi += '<button type="button" class="petak tk-' + tingkat(v) + '" data-aksi="tren-hari" data-hari="' + t + '" data-kontrol="hari-' + t + '" aria-pressed="' + (t === o.hari) + '"' +
        (t === o.kini ? ' aria-current="date"' : '') + (luar ? ' disabled' : t === fokus ? '' : ' tabindex="-1"') + (i === 1 ? ' style="grid-column-start:' + (mulai + 1) + '"' : '') +
        ' aria-label="' + namaHari(t) + (luar ? '' : v ? ', pengeluaran ' + rp(v) : ', tidak ada pengeluaran') + '">' + i +
        (v ? balon(rp(v), (mulai + i - 1) % 7, 7) : '') + '</button>';
    }
    var daftar = o.hari ? o.trx.filter(function (x) { return x.jenis === 'keluar' && x.tanggal === o.hari; }).sort(function (p, q) { return q.nominal - p.nominal; }) : [];
    var ket = o.hari ? namaHari(o.hari) + ': ' + (daftar.length ? rp(harian[o.hari]) + (daftar.length > 1 ? ' dari ' + daftar.length + ' catatan' : '') : 'tidak ada pengeluaran') + '.'
      : !besar ? 'Belum ada pengeluaran yang tercatat di bulan ini.'
      : 'Paling besar ' + namaHari(besar) + ', ' + rp(harian[besar]) + '.' + (kosong ? ' Ada ' + kosong + ' hari tanpa pengeluaran.' : '');
    return '<section class="kartu tumpuk-16" aria-labelledby="judulKalender"><div class="tumpuk-4"><h2 id="judulKalender">Kalender pengeluaran</h2><p>' + ket + '</p></div>' +
      '<div class="tumpuk-4"><div class="kepala-kalender">' + tombolGeser(o, 'kalender', -1) + '<strong class="judul-kalender">' + H.namaBulan(b) + '</strong>' + tombolGeser(o, 'kalender', 1) + '</div>' +
      '<div class="kisi-hari nama-hari kisi-petak" aria-hidden="true">' + NAMA_HARI.map(function (h, j) { return '<span' + (j ? '' : ' class="minggu"') + '>' + h + '</span>'; }).join('') + '</div>' +
      '<div class="kisi-hari kisi-petak" role="group" aria-label="Pengeluaran per hari, ' + H.namaBulan(b) + '" data-panah="7">' + kisi + '</div></div>' +
      '<ul class="kunci-kalender" aria-label="Arti warna">' + [0, 1, 2].map(function (j) { return '<li><i class="tk-' + (j + 1) + '"></i><span class="sr">di bawah</span><span aria-hidden="true">&lt;</span>' + singkat(batas[j]) + '</li>'; }).join('') +
        '<li><i class="tk-4"></i>' + singkat(batas[2]) + ' ke atas</li></ul>' +
      (daftar.length ? '<div class="daftar-hari" id="hariTren">' + daftar.map(function (x) { return ui.barisTrx(x, { tanggal: false }); }).join('') + '</div>' : '') + '</section>';
  }

  /* ================= Tabel angka ================= */

  function tabelAngka(o) {
    var ada = o.tren.filter(function (t) { return t.ada; }).reverse(), sisih = ada.some(function (t) { return t.sisih || t.ambil; });
    var kepala = ['Bulan', 'Pemasukan', 'Pengeluaran'].concat(sisih ? ['Disisihkan'] : [], ['Sisa di buku kas', 'Total dompet']);
    return '<details class="rinci" id="tabelTren"><summary>' + ikon('dokumen', 20) + '<span>Lihat angkanya</span>' + ikon('bawah', 18) + '</summary>' +
      '<div class="gulir-tabel" tabindex="0" role="region" aria-label="Tabel angka tren, bisa digeser ke samping"><table class="tabel"><caption class="sr">Angka tren ' + o.rentang + ' bulan, terbaru di atas</caption>' +
      '<thead><tr>' + kepala.map(function (k) { return '<th scope="col">' + k + '</th>'; }).join('') + '</tr></thead><tbody>' + ada.map(function (t) {
        return '<tr><th scope="row">' + pendek(t.bulan) + ' ' + t.bulan.slice(0, 4) + '</th>' +
          [t.masuk, t.keluar].concat(sisih ? [t.sisih - t.ambil] : [], [t.sisaBk, t.total]).map(function (v) { return '<td' + (v < 0 ? ' class="merah"' : '') + '>' + H.formatAngka(v) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>' +
      '<p>Dalam rupiah.' + (sisih ? ' Disisihkan sudah dikurangi yang diambil lagi dari tabungan.' : '') + '</p></details>';
  }

  /* ================= Halaman ================= */

  function tanggalPertama(d) {
    return d.transaksi.concat(d.pindah, d.penyesuaian).reduce(function (a, x) { return !a || x.tanggal < a ? x.tanggal : a; }, '');
  }

  BP.halaman.tren = function (q) {
    var kini = BP.hariIni(), bIni = kini.slice(0, 7), d = dataTren(), rw = BP.ringkasDompet();
    var semua = H.trenBulanan(d, kini, 12, rw.total), ada = semua.filter(function (t) { return t.ada; });
    var dasar = { judul: 'Tren keuangan', kembali: '#/beranda', nav: 'beranda m-tren' };
    if (!ada.length) {
      return Object.assign(dasar, { html: '<div class="sempit"><div class="kartu">' + ui.kosong('batang', 'Belum ada catatan', 'Grafiknya terisi sendiri setelah kamu mencatat pemasukan dan pengeluaran.', '<a class="tombol tombol-primer" href="#/catat">Catat transaksi</a>') + '</div></div>' });
    }
    // Rentang awal mengikuti panjang catatan: pengguna baru langsung melihat grafik yang terisi.
    var bulan = ada.some(function (t) { return t.bulan === q.bulan; }) ? q.bulan : bIni, umur = BP.selisihBulan(bulan, bIni) + 1;
    var rentang = Number(q.rentang);
    if (RENTANG.indexOf(rentang) < 0) rentang = Math.max(ada.length <= 3 ? 3 : 6, RENTANG.filter(function (r) { return r >= umur; })[0]);
    if (umur > rentang) bulan = bIni;
    var tren = semua.slice(-rentang), x = tren.filter(function (t) { return t.bulan === bulan; })[0];
    var tanggalAwal = tanggalPertama(d);
    var hari = H.validISO(q.hari) && q.hari.slice(0, 7) === bulan && q.hari <= kini && q.hari >= tanggalAwal ? q.hari : '';
    var o = {
      d: d, tren: tren, x: x, rentang: rentang, hari: hari, kini: kini, bIni: bIni, trx: BP.trxBukuKas(), adaLuar: rw.jumlahLuar > 0 || rw.luar !== 0,
      awal: tanggalAwal.slice(0, 7), tanggalAwal: tanggalAwal, sebagian: bulan === bIni && Number(kini.slice(8)) < H.jumlahHariBulan(bIni)
    };
    pilihan = { rentang: rentang, bulan: bulan, hari: hari };
    var segmen = '<nav class="segmen" aria-label="Rentang">' + RENTANG.map(function (r) {
      return '<a href="' + alamat({ rentang: r, bulan: umur <= r ? bulan : '' }) + '"' + (r === rentang ? ' aria-current="page"' : '') + '>' + r + ' bulan</a>';
    }).join('') + '</nav>';
    return Object.assign(dasar, {
      html: '<div class="halaman-tren tumpuk-16">' + segmen + '<div class="dua-kolom"><div class="tumpuk-16">' + kartuSisa(o) + kartuArah(o) + '</div>' +
        '<div class="tumpuk-16">' + kartuTotal(o) + kartuKalender(o) + '</div></div>' + tabelAngka(o) + '</div>',
      setelah: function (main) {
        var tabel = main.querySelector('#tabelTren');
        tabel.open = tabelTerbuka;
        tabel.addEventListener('toggle', function () { tabelTerbuka = tabel.open; });
        // Catatan dibuka dari kalender: saat kembali, layarnya tetap di kalender.
        Array.prototype.forEach.call(main.querySelectorAll('#hariTren a'), function (a) {
          a.addEventListener('click', function () { tempatKembali = { hash: location.hash, y: window.scrollY }; });
        });
        if (tempatKembali && !jangkar) {
          if (tempatKembali.hash === location.hash) window.scrollTo(0, tempatKembali.y);
          tempatKembali = null;
        }
        if (jangkar) {
          var j = jangkar, baru = main.querySelector('[data-kontrol="' + j.kunci + '"]');
          jangkar = null;
          if (!baru) return;
          window.scrollBy(0, baru.getBoundingClientRect().top - j.atas);
          if (j.fokus) baru.focus({ preventScroll: true });
        }
      }
    });
  };

  // Isi di atas tombol bisa bertambah atau berkurang barisnya, jadi letak tombolnya dicatat lalu disamakan lagi.
  function ganti(el, baru) {
    jangkar = { kunci: el.getAttribute('data-kontrol'), atas: el.getBoundingClientRect().top, fokus: document.activeElement === el };
    BP.ganti(alamat(Object.assign({}, pilihan, baru)), { tetap: true });
  }
  BP.aksi['tren-bulan'] = function (el) {
    var b = el.getAttribute('data-bulan');
    if (b && b !== pilihan.bulan) ganti(el, { bulan: b, hari: '' });
  };
  BP.aksi['tren-hari'] = function (el) {
    var h = el.getAttribute('data-hari');
    ganti(el, { hari: h === pilihan.hari ? '' : h });
  };

  // Tombol panah berpindah bulan di grafik dan berpindah hari atau minggu di kalender (data-panah = jumlah per baris).
  document.addEventListener('keydown', function (e) {
    var wadah = e.target.closest && e.target.closest('[data-panah]');
    if (!wadah || e.altKey || e.ctrlKey || e.metaKey) return;
    var turun = Number(wadah.getAttribute('data-panah')) || 0, semua = Array.prototype.slice.call(wadah.querySelectorAll('button:not(:disabled)'));
    var i = semua.indexOf(e.target), ke = { ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i - turun, ArrowDown: i + turun, Home: 0, End: semua.length - 1 }[e.key];
    if (i < 0 || ke === undefined || (!turun && /Up|Down/.test(e.key))) return;
    e.preventDefault();
    if (semua[ke]) semua[ke].focus();
  });

  /* ================= Cuplikan di Beranda ================= */

  // Kartu kecil di Beranda: enam bulan terakhir dan arahnya, tanpa nominal supaya aman saat saldo disembunyikan.
  // Muncul setelah ada catatan di dua bulan.
  BP.cuplikanTren = function () {
    var kini = BP.hariIni(), d = dataTren(), tren = H.trenBulanan(d, kini, 6, 0), ada = tren.filter(function (t) { return t.ada && (t.masuk || t.keluar); });
    if (ada.length < 2) return '';
    var maks = ada.reduce(function (a, t) { return Math.max(a, t.masuk, t.keluar); }, 0), a = H.arahKeuangan(d, kini, 6), arah = a.masuk.rata > 0 ? a.sisa.arah : a.keluar.arah;
    var nama = a.masuk.rata > 0 ? 'Sisa pemasukan' : 'Pengeluaran';
    return '<a class="kartu kartu-tautan baris cuplikan-tren" href="#/tren"><div class="isi-penuh tumpuk-4"><strong>Tren keuangan</strong><span class="kecil redup">' +
      (arah === 'stabil' ? nama + ' cukup stabil' : arah === 'berubah' ? nama + ' masih naik turun' : arah ? nama + ' cenderung ' + arah : 'Bandingkan ' + ada.length + ' bulan terakhir') + '</span></div>' +
      '<span class="mini-tren" aria-hidden="true">' + tren.map(function (t, i) { return '<span>' + tumpukan(t, (Math.max(t.masuk, t.keluar) / maks * 100).toFixed(1) + '%', i) + '</span>'; }).join('') + '</span>' + ikon('kanan', 20) + '</a>';
  };
})();
