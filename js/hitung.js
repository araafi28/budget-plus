/*
 * Budget+ · Rumus hitungan
 * --------------------------------------------------------------
 * Fungsi murni (tanpa tampilan dan tanpa penyimpanan) sehingga bisa
 * diuji terpisah. Semua angka acuan diambil dari parameter.js.
 * Tanggal ditulis sebagai teks "YYYY-MM-DD" (tanggal lokal pengguna).
 */
(function (root) {
  'use strict';

  var PAR = function () { return root.BP_PARAMETER; };
  var MAKS_NOMINAL = 999999999999; // Rp999.999.999.999

  /* ---------------- Angka dan rupiah ---------------- */

  function bulat(n) {
    n = Number(n);
    if (!isFinite(n)) return 0;
    return Math.round(n);
  }

  function formatAngka(n) {
    var neg = n < 0;
    var s = Math.abs(bulat(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '−' : '') + s;
  }

  function formatRupiah(n, tandaPlus) {
    var v = bulat(n);
    var tanda = v < 0 ? '−' : (tandaPlus && v > 0 ? '+' : '');
    return tanda + 'Rp' + formatAngka(Math.abs(v));
  }

  // Rupiah ringkas untuk label grafik: 316,8 jt / 1,2 M
  var SATUAN = [[1, ''], [1e3, ' rb'], [1e6, ' jt'], [1e9, ' M'], [1e12, ' T']];
  function formatRingkas(n) {
    var v = Math.abs(bulat(n)), i = 0;
    while (i < 4 && v >= SATUAN[i + 1][0]) i++;
    function nilai() { return Math.round(v / SATUAN[i][0] * 10) / 10; }
    // 999.950 dibulatkan menjadi 1000 rb, jadi naik ke satuan berikutnya: Rp1 jt.
    if (i > 0 && i < 4 && nilai() >= 1000) i++;
    return (n < 0 ? '−' : '') + 'Rp' + nilai().toString().replace('.', ',') + SATUAN[i][1];
  }

  // Ambil angka bulat dari isian ("Rp8.000.000" -> 8000000). Teks yang ditempel boleh memuat sen
  // ("Rp50.000,00" atau "50,000.00" -> 50000) atau satuan ("1,5 jt" -> 1500000).
  var KALI = { rb: 1e3, ribu: 1e3, jt: 1e6, juta: 1e6 };
  function parseAngka(teks) {
    var s = String(teks == null ? '' : teks).trim().replace(/^rp\.?\s*/i, '');
    var satuan = /^(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d{1,2})?)\s*(rb|ribu|jt|juta)$/i.exec(s);
    if (satuan) {
      var angka = /\.\d{3}/.test(satuan[1]) ? satuan[1].replace(/\./g, '') : satuan[1].replace(',', '.');
      return Math.min(bulat(Number(angka) * KALI[satuan[2].toLowerCase()]), MAKS_NOMINAL);
    }
    // Sen hanya dibuang dari angka yang bentuknya utuh. "1.00" bukan sen, itu "1.000" yang baru dihapus satu angkanya.
    var sen = /^(\d{1,3}(?:\.\d{3})+|\d+),\d{1,2}$/.exec(s) || /^(\d{1,3}(?:,\d{3})+|\d{4,})\.\d{1,2}$/.exec(s);
    var d = (sen ? sen[1] : s).replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '');
    if (!d) return 0;
    if (d.length > 12) d = d.slice(0, 12);
    return Math.min(Number(d), MAKS_NOMINAL);
  }

  // Angka desimal gaya Indonesia ("6,5" -> 6.5).
  function parseDesimal(teks) {
    var s = String(teks == null ? '' : teks).trim().replace(/\s/g, '');
    if (!s) return 0;
    if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
    var v = parseFloat(s.replace(/[^0-9.\-]/g, ''));
    return isFinite(v) ? v : 0;
  }

  // 0.571 -> "57%", 0.4313 dengan 1 desimal -> "43,1%"
  function formatPersen(x, desimal) {
    if (!isFinite(x)) return '0%';
    var k = Math.pow(10, desimal || 0);
    var v = Math.round(x * 100 * k) / k;
    return v.toString().replace('.', ',') + '%';
  }

  // Persen yang tampil di sebelah batasnya. Pembulatan tidak boleh membuat nilai tampak sama dengan batas:
  // 9,6% dengan batas 10% ditulis "9,6%", bukan "10%". Untuk progres (batas 1), 99,6% tidak menjadi "100%".
  function formatPersenBatas(x, batas, desimal) {
    if (batas == null) batas = 1;
    var teks = formatPersen(x, desimal);
    if (!isFinite(x) || Math.abs(x - batas) < 1e-9 || teks !== formatPersen(batas, desimal)) return teks;
    var v = x < batas ? Math.floor(x * 1000 + 1e-6) : Math.ceil(x * 1000 - 1e-6);
    return (v / 10).toString().replace('.', ',') + '%';
  }

  /* ---------------- Tanggal ---------------- */

  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var BULAN_HIJRIAH = ['Muharram', 'Safar', 'Rabiulawal', 'Rabiulakhir', 'Jumadilawal', 'Jumadilakhir', 'Rajab', 'Syakban', 'Ramadan', 'Syawal', 'Zulkaidah', 'Zulhijah'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // Date lokal -> "YYYY-MM-DD"
  function keISO(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function validISO(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    var p = s.split('-').map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return d.getUTCFullYear() === p[0] && d.getUTCMonth() === p[1] - 1 && d.getUTCDate() === p[2];
  }

  // "YYYY-MM-DD" -> Date UTC tengah malam (untuk hitung hari, bebas zona waktu)
  function utc(s) {
    var p = s.split('-').map(Number);
    return new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  }

  function dariUTC(d) {
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }

  function tambahHari(s, n) {
    var d = utc(s);
    d.setUTCDate(d.getUTCDate() + n);
    return dariUTC(d);
  }

  function selisihHari(dari, ke) {
    return Math.round((utc(ke) - utc(dari)) / 86400000);
  }

  function kunciBulan(s) { return s.slice(0, 7); }

  function tambahBulan(kunci, n) {
    var p = kunci.split('-').map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1 + n, 1));
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1);
  }

  function jumlahHariBulan(kunci) {
    var p = kunci.split('-').map(Number);
    return new Date(Date.UTC(p[0], p[1], 0)).getUTCDate();
  }

  // Tanggal ke-n dalam bulan; bila bulan lebih pendek, pakai hari terakhir.
  function tanggalDalamBulan(kunci, hari) {
    var h = Math.min(Math.max(1, hari), jumlahHariBulan(kunci));
    return kunci + '-' + pad(h);
  }

  function namaBulan(kunci) {
    var p = kunci.split('-').map(Number);
    return BULAN[p[1] - 1] + ' ' + p[0];
  }

  function namaBulanSaja(kunci) {
    return BULAN[Number(kunci.split('-')[1]) - 1];
  }

  // gaya: 'panjang' (Jumat, 25 Des 2026) | 'sedang' (25 Des 2026) | 'pendek' (25 Des)
  function formatTanggal(s, gaya) {
    if (!validISO(s)) return '-';
    var d = utc(s);
    var dasar = d.getUTCDate() + ' ' + BULAN_PENDEK[d.getUTCMonth()];
    if (gaya === 'pendek') return dasar;
    var lengkap = dasar + ' ' + d.getUTCFullYear();
    if (gaya === 'panjang') return HARI[d.getUTCDay()] + ', ' + lengkap;
    if (gaya === 'penuh') return d.getUTCDate() + ' ' + BULAN[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
    return lengkap;
  }

  /* ---------------- Kalender Hijriah (Umm al-Qura) ---------------- */

  var fmtUQ = null, dukungUQ = null;
  function siapkanUQ() {
    if (dukungUQ !== null) return;
    try {
      fmtUQ = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
      dukungUQ = fmtUQ.resolvedOptions().calendar === 'islamic-umalqura';
    } catch (e) { dukungUQ = false; }
  }

  // Cadangan bila browser tidak mendukung Umm al-Qura: kalender Hijriah tabular.
  function hijriahTabular(s) {
    var d = utc(s);
    var jd = Math.floor(d.getTime() / 86400000) + 2440588; // Julian Day Number
    var l = jd - 1948440 + 10632;
    var n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    var j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    var m = Math.floor((24 * l) / 709);
    var day = l - Math.floor((709 * m) / 24);
    var y = 30 * n + j - 30;
    return { y: y, m: m, d: day };
  }

  // "YYYY-MM-DD" -> { y, m, d } Hijriah
  function hijriah(s) {
    siapkanUQ();
    if (!dukungUQ) return hijriahTabular(s);
    var o = {};
    fmtUQ.formatToParts(utc(s)).forEach(function (p) {
      if (p.type === 'year' || p.type === 'month' || p.type === 'day') o[p.type] = parseInt(p.value, 10);
    });
    return { y: o.year, m: o.month, d: o.day };
  }

  function formatHijriah(s) {
    var h = hijriah(s);
    return h.d + ' ' + BULAN_HIJRIAH[h.m - 1] + ' ' + h.y + ' H';
  }

  function bandingHijriah(a, b) {
    if (a.y !== b.y) return a.y - b.y;
    if (a.m !== b.m) return a.m - b.m;
    return a.d - b.d;
  }

  // Tanggal Masehi pertama yang jatuh pada (atau setelah) tanggal Hijriah tertentu.
  function cariTanggalHijriah(y, m, d, mulaiCari) {
    var target = { y: y, m: m, d: d };
    var s = mulaiCari;
    for (var i = 0; i < 800; i++) {
      if (bandingHijriah(hijriah(s), target) >= 0) return s;
      s = tambahHari(s, 1);
    }
    return null;
  }

  // Akhir haul: tanggal yang sama setahun Hijriah kemudian.
  function akhirHaul(mulai) {
    var h = hijriah(mulai);
    return cariTanggalHijriah(h.y + 1, h.m, h.d, tambahHari(mulai, 340));
  }

  /* ---------------- Transaksi ---------------- */

  function dalamBulan(transaksi, kunci) {
    return transaksi.filter(function (t) { return t.tanggal.slice(0, 7) === kunci; });
  }

  function jumlah(transaksi, jenis) {
    return transaksi.reduce(function (a, t) { return a + (t.jenis === jenis ? t.nominal : 0); }, 0);
  }

  function ringkasBulan(transaksi, kunci) {
    var daftar = dalamBulan(transaksi, kunci);
    var masuk = jumlah(daftar, 'masuk');
    var keluar = jumlah(daftar, 'keluar');
    var perKategori = {};
    daftar.forEach(function (t) {
      if (t.jenis !== 'keluar') return;
      perKategori[t.kategori] = (perKategori[t.kategori] || 0) + t.nominal;
    });
    var kategori = Object.keys(perKategori).map(function (k) {
      return { nama: k, nominal: perKategori[k], porsi: keluar > 0 ? perKategori[k] / keluar : 0 };
    }).sort(function (a, b) { return b.nominal - a.nominal; });
    return { masuk: masuk, keluar: keluar, selisih: masuk - keluar, porsiKeluar: masuk > 0 ? keluar / masuk : null, kategori: kategori, jumlah: daftar.length };
  }

  function saldoTercatat(transaksi) {
    return jumlah(transaksi, 'masuk') - jumlah(transaksi, 'keluar');
  }

  /* ---------------- Cek kesehatan arus kas ---------------- */

  // konsumsi = pengeluaran selain cicilan dan zakat & infak
  // cicilan  = pengeluaran kategori Cicilan
  // tabungan = pendapatan − seluruh pengeluaran (sisa yang tidak dibelanjakan)
  function arusKas(transaksi, kunci) {
    var p = PAR();
    var daftar = dalamBulan(transaksi, kunci);
    var pendapatan = jumlah(daftar, 'masuk');
    var cicilan = 0, zakatInfak = 0, konsumsi = 0;
    daftar.forEach(function (t) {
      if (t.jenis !== 'keluar') return;
      if (t.kategori === p.kategori.cicilan) cicilan += t.nominal;
      else if (t.kategori === p.kategori.zakatInfak) zakatInfak += t.nominal;
      else konsumsi += t.nominal;
    });
    var totalKeluar = cicilan + zakatInfak + konsumsi;
    var sisa = pendapatan - totalKeluar;
    if (pendapatan <= 0) {
      return { adaPendapatan: false, pendapatan: 0, totalKeluar: totalKeluar };
    }
    var b = p.arusKas.batas;
    var pos = [
      { kunci: 'konsumsi', label: 'Konsumsi', nominal: konsumsi, porsi: konsumsi / pendapatan, batas: b.konsumsiMaks, arah: 'maks', rata: p.arusKas.rataNasional.konsumsi },
      { kunci: 'cicilan', label: 'Cicilan', nominal: cicilan, porsi: cicilan / pendapatan, batas: b.cicilanMaks, arah: 'maks', rata: p.arusKas.rataNasional.cicilan },
      { kunci: 'tabungan', label: 'Tabungan', nominal: Math.max(0, sisa), porsi: Math.max(0, sisa) / pendapatan, batas: b.tabunganMin, arah: 'min', rata: p.arusKas.rataNasional.tabungan }
    ];
    pos.forEach(function (x) {
      x.masalah = x.arah === 'maks' ? x.porsi > x.batas + 1e-9 : x.porsi < x.batas - 1e-9;
      x.status = x.masalah ? (x.arah === 'maks' ? 'Berlebih' : 'Kurang') : 'Sehat';
    });
    return {
      adaPendapatan: true, pendapatan: pendapatan, totalKeluar: totalKeluar, sisa: sisa,
      defisit: sisa < 0, zakatInfak: zakatInfak, porsiZakatInfak: zakatInfak / pendapatan, pos: pos,
      jumlahMasalah: pos.filter(function (x) { return x.masalah; }).length
    };
  }

  /* ---------------- Usulan alokasi ---------------- */

  // Bagian sekian persen, dibulatkan ke bawah. 1e-6 menahan galat pecahan biner (29% dari 1.500.000 = 434.999,99…).
  function bagianPersen(nominal, persen) { return Math.floor(nominal * persen + 1e-6); }

  // persen: { kebutuhan, danaDarurat, pensiun, zakatInfak } (pecahan, total 1)
  // penghasilanBulan: total pemasukan bulan itu, karena nisab bulanan dilihat dari total sebulan,
  // bukan dari satu pemasukan. bulan ("YYYY-MM") menentukan nisab yang berlaku.
  function alokasi(pendapatan, persen, penghasilanBulan, bulan) {
    var p = PAR();
    var pos = p.alokasi.pos.map(function (x) {
      var pr = persen && persen[x.kunci] != null ? persen[x.kunci] : x.persen;
      return { kunci: x.kunci, label: x.label, persen: pr, nominal: bagianPersen(pendapatan, pr), warna: x.warna, ket: x.ket };
    });
    // Selisih pembulatan masuk ke pos kebutuhan agar total sama persis.
    var total = pos.reduce(function (a, x) { return a + x.nominal; }, 0);
    var sumPersen = pos.reduce(function (a, x) { return a + x.persen; }, 0);
    if (Math.abs(sumPersen - 1) < 1e-6) pos[0].nominal += pendapatan - total;
    var wajib = Math.max(pendapatan, penghasilanBulan || 0) >= nisabPada(bulan).bulanan;
    var zakat = wajib ? bulat(pendapatan * p.zakat.tarif) : 0;
    var posZakat = pos[3];
    posZakat.wajibZakat = wajib;
    posZakat.zakatPenuh = zakat;
    posZakat.zakat = Math.min(zakat, posZakat.nominal);
    posZakat.kurangZakat = zakat - posZakat.zakat;
    posZakat.infak = posZakat.nominal - posZakat.zakat;
    return pos;
  }

  /* ---------------- Dana darurat ---------------- */

  // Rata-rata pengeluaran bulanan dari bulan-bulan lengkap terakhir yang ada datanya.
  // Bulan pertama yang baru dicatat sesudah tanggal 10 belum mewakili sebulan penuh, jadi tidak ikut dirata-rata.
  var TANGGAL_MULAI_PENUH = 10;
  function rataPengeluaranBulanan(transaksi, hariIniISO, jumlahBulan) {
    jumlahBulan = jumlahBulan || PAR().danaDarurat.bulanRataRata;
    var kini = kunciBulan(hariIniISO);
    var bulanAda = {}, pertama = null;
    transaksi.forEach(function (t) {
      var b = t.tanggal.slice(0, 7);
      if (!pertama || t.tanggal < pertama) pertama = t.tanggal;
      if (t.jenis === 'keluar' && b < kini) bulanAda[b] = (bulanAda[b] || 0) + t.nominal;
    });
    var sebagian = null; // bulan pertama yang tidak penuh
    if (pertama && Number(pertama.slice(8, 10)) > TANGGAL_MULAI_PENUH && bulanAda[pertama.slice(0, 7)]) {
      sebagian = { bulan: pertama.slice(0, 7), nilai: bulanAda[pertama.slice(0, 7)] };
      delete bulanAda[sebagian.bulan];
    }
    var kunci = Object.keys(bulanAda).sort().reverse().slice(0, jumlahBulan);
    if (!kunci.length) {
      // Belum ada bulan lengkap: perkiraan dari bulan berjalan, atau dari bulan pertama bila angkanya lebih besar.
      var berjalan = jumlah(dalamBulan(transaksi, kini), 'keluar');
      if (sebagian && sebagian.nilai > berjalan) return { nilai: sebagian.nilai, bulan: [sebagian.bulan], perkiraan: true };
      return { nilai: berjalan, bulan: berjalan > 0 ? [kini] : [], perkiraan: true };
    }
    var total = kunci.reduce(function (a, k) { return a + bulanAda[k]; }, 0);
    return { nilai: bulat(total / kunci.length), bulan: kunci.sort(), perkiraan: false };
  }

  function targetDanaDarurat(pengeluaranBulanan, status) {
    var s = PAR().danaDarurat.status[status] || PAR().danaDarurat.status.lajang;
    return {
      label: s.label, teks: s.teks, kelipatanAwal: s.awal, kelipatanPenuh: s.penuh,
      awal: pengeluaranBulanan * s.awal,
      penuh: s.penuh ? pengeluaranBulanan * s.penuh : null
    };
  }

  // Catatan yang sudah menjadi saldo dompet (dompetId terisi) tidak dihitung lagi supaya tidak dobel.
  function totalDanaDarurat(setoran) {
    return setoran.reduce(function (a, s) { return s.dompetId ? a : a + (s.jenis === 'tarik' ? -s.nominal : s.nominal); }, 0);
  }

  function progres(nilai, target) {
    if (!target || target <= 0) return 0;
    return Math.max(0, nilai / target);
  }

  /* ---------------- Zakat ---------------- */

  // Nisab yang berlaku pada satu tanggal. "YYYY-MM" dibaca sebagai akhir bulan itu; kosong = nisab sekarang.
  function nisabPada(waktu) {
    var z = PAR().zakat, kini = { bulanan: z.nisabBulanan, tahunan: z.nisabTahunan };
    var t = waktu && waktu.length === 7 ? tanggalDalamBulan(waktu, 31) : waktu;
    if (!t || t >= z.berlakuNisab) return kini;
    var lama = (z.nisabLama || []).slice().sort(function (a, b) { return a.berlaku < b.berlaku ? 1 : -1; });
    for (var i = 0; i < lama.length; i++) if (lama[i].berlaku <= t) return lama[i];
    return lama[lama.length - 1] || kini;
  }

  function zakatPenghasilanBulan(penghasilan, bulan) {
    var tarif = PAR().zakat.tarif, nisab = nisabPada(bulan).bulanan;
    var wajib = penghasilan >= nisab;
    return { penghasilan: penghasilan, nisab: nisab, wajib: wajib, zakat: wajib ? bulat(penghasilan * tarif) : 0, tarif: tarif };
  }

  // Akhir periode Januari–Desember.
  function zakatPenghasilanTahun(totalSetahun, sudahDibayar, tahun) {
    var tarif = PAR().zakat.tarif, nisab = nisabPada(tahun ? tahun + '-12' : null).tahunan;
    var wajib = totalSetahun >= nisab;
    var zakatSetahun = wajib ? bulat(totalSetahun * tarif) : 0;
    return {
      total: totalSetahun, nisab: nisab, wajib: wajib, zakatSetahun: zakatSetahun,
      sudahDibayar: sudahDibayar, kekurangan: Math.max(0, zakatSetahun - sudahDibayar)
    };
  }

  // catatan: [{ tanggal, saldo }] saldo total simpanan tercatat.
  // Haul dimulai saat saldo mencapai nisab, dimulai ulang bila saldo turun
  // di bawah nisab, dan selesai setelah satu tahun Hijriah.
  function statusHaul(catatan, hariIniISO) {
    var nisab = nisabPada(hariIniISO).tahunan;
    var tarif = PAR().zakat.tarif;
    var rek = catatan.filter(function (c) { return validISO(c.tanggal) && c.tanggal <= hariIniISO; })
      .slice().sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : 0; });
    // Dua catatan di tanggal yang sama: yang terakhir ditulis yang berlaku (biasanya pembetulan salah ketik).
    rek = rek.filter(function (c, i) { return i === rek.length - 1 || rek[i + 1].tanggal !== c.tanggal; });
    function cukup(saldo, t) { return saldo >= nisabPada(t).tahunan; }
    function saldoPada(t) {
      var s = null;
      for (var i = 0; i < rek.length; i++) { if (rek[i].tanggal <= t) s = rek[i].saldo; else break; }
      return s == null ? 0 : s;
    }
    var selesai = [];
    var mulai = null;
    function tutupHaulSampai(batas) {
      var aman = 0;
      while (mulai && aman++ < 50) {
        var akhir = akhirHaul(mulai);
        if (!akhir || akhir > batas) break;
        var saldoAkhir = saldoPada(akhir);
        // Di hari haul berakhir saldonya sudah di bawah nisab: tidak wajib, haul dimulai ulang nanti.
        if (!cukup(saldoAkhir, akhir)) { mulai = null; break; }
        selesai.push({ mulai: mulai, akhir: akhir, saldoAkhir: saldoAkhir, zakat: bulat(saldoAkhir * tarif) });
        mulai = akhir;
      }
    }
    for (var i = 0; i < rek.length; i++) {
      var r = rek[i];
      tutupHaulSampai(r.tanggal);
      if (mulai && !cukup(r.saldo, r.tanggal)) mulai = null;
      if (!mulai && cukup(r.saldo, r.tanggal)) mulai = r.tanggal;
    }
    tutupHaulSampai(hariIniISO);
    var saldoTerakhir = rek.length ? rek[rek.length - 1].saldo : 0;
    var berjalan = null;
    if (mulai) {
      var akhir = akhirHaul(mulai);
      berjalan = {
        mulai: mulai, akhir: akhir, sisaHari: selisihHari(hariIniISO, akhir),
        lamaHari: selisihHari(mulai, akhir), sudahHari: selisihHari(mulai, hariIniISO)
      };
    }
    return {
      nisab: nisab, saldoTerakhir: saldoTerakhir, adaCatatan: rek.length > 0,
      mencapaiNisab: saldoTerakhir >= nisab, berjalan: berjalan, selesai: selesai,
      perkiraanZakat: bulat(saldoTerakhir * tarif)
    };
  }

  function zakatFitrah(jiwa, perJiwa) {
    perJiwa = perJiwa || PAR().zakat.fitrahPerJiwa;
    jiwa = Math.max(0, Math.floor(jiwa || 0));
    return { jiwa: jiwa, perJiwa: perJiwa, total: jiwa * perJiwa };
  }

  // Idulfitri (1 Syawal) untuk tahun Hijriah yang sedang/akan berjalan. Sampai 7 Syawal masih memakai tahun ini:
  // Idulfitri menurut pemerintah bisa sehari sesudah Umm al-Qura, dan zakat yang ditandai saat Lebaran
  // harus tercatat untuk Ramadan yang baru lewat.
  var SYAWAL_MASIH_TAHUN_INI = 7;
  function jadwalFitrah(hariIniISO) {
    var h = hijriah(hariIniISO);
    var tahun = h.m > 10 || (h.m === 10 && h.d > SYAWAL_MASIH_TAHUN_INI) ? h.y + 1 : h.y;
    var param = PAR().zakat.idulfitri[String(tahun)];
    var idul = param ? param.tanggal : cariTanggalHijriah(tahun, 10, 1, tambahHari(hariIniISO, -SYAWAL_MASIH_TAHUN_INI - 3));
    var ramadan = cariTanggalHijriah(tahun, 9, 1, tambahHari(idul, -40));
    var pengingat = tambahHari(idul, -PAR().zakat.pengingatFitrahHariSebelum);
    return {
      tahunHijriah: tahun, idulfitri: idul, awalRamadan: ramadan, pengingat: pengingat,
      keterangan: param ? param.keterangan : 'Tanggal dihitung dari kalender Umm al-Qura; tanggal resmi pemerintah bisa berbeda satu hari.',
      // Sehari sesudah 1 Syawal Umm al-Qura masih diingatkan, untuk yang mengikuti tanggal pemerintah.
      dalamMasaPengingat: hariIniISO >= ramadan && hariIniISO <= tambahHari(idul, 1),
      sisaHari: selisihHari(hariIniISO, idul)
    };
  }

  /* ---------------- Simulasi pensiun ---------------- */

  function nilaiMasaDepan(setoran, rTahunan, bulan) {
    if (!rTahunan) return setoran * bulan;
    var i = rTahunan / 12;
    return setoran * (Math.pow(1 + i, bulan) - 1) / i;
  }

  // masukan: { setoran, usia, usiaPensiun, imbalPersen, target }
  function simulasiPensiun(m) {
    var tahun = Math.max(0, Math.floor(m.usiaPensiun) - Math.floor(m.usia));
    var bulan = tahun * 12;
    var r = (m.imbalPersen || 0) / 100;
    // Dana awal (saldo dompet pensiun) ikut tumbuh dengan imbal hasil yang sama.
    var awal = Math.max(0, bulat(m.saldoAwal || 0));
    function nilaiAwal(n) { return r > 0 ? awal * Math.pow(1 + r / 12, n) : awal; }
    var totalSetoran = m.setoran * bulan;
    var nilaiAkhir = r > 0 ? bulat(nilaiMasaDepan(m.setoran, r, bulan) + nilaiAwal(bulan)) : totalSetoran + awal;
    var titikTahun = PAR().pensiun.titikGrafik.filter(function (t) { return t < tahun; });
    if (tahun > 0) titikTahun.push(tahun);
    var titik = titikTahun.map(function (t) {
      return { tahun: t, usia: Math.floor(m.usia) + t, setoran: awal + m.setoran * t * 12, nilai: bulat(nilaiMasaDepan(m.setoran, r, t * 12) + nilaiAwal(t * 12)) };
    });
    var target = m.target || 0;
    var setoranDibutuhkan = null;
    if (target > 0 && bulan > 0) {
      var kurang = Math.max(0, target - nilaiAwal(bulan));
      setoranDibutuhkan = r > 0 ? Math.ceil(kurang * (r / 12) / (Math.pow(1 + r / 12, bulan) - 1)) : Math.ceil(kurang / bulan);
    }
    return {
      tahun: tahun, bulan: bulan, totalSetoran: totalSetoran, nilaiAkhir: nilaiAkhir, pakaiImbal: r > 0, saldoAwal: awal,
      imbal: r, titik: titik, target: target, progresTarget: target > 0 ? nilaiAkhir / target : null,
      setoranDibutuhkan: setoranDibutuhkan
    };
  }

  /* ---------------- Split bill ---------------- */

  function totalTagihan(subtotal, pajak, layanan) {
    return Math.max(0, bulat(subtotal) + bulat(pajak) + bulat(layanan));
  }

  // Bagi rata. Sisa pembulatan masuk ke bagian pengguna.
  function bagiRata(total, jumlahOrang) {
    jumlahOrang = Math.max(1, Math.floor(jumlahOrang));
    var per = Math.floor(total / jumlahOrang);
    var sisa = total - per * jumlahOrang;
    return { perOrang: per, bagianSaya: per + sisa, sisa: sisa };
  }

  /* ---------------- Tren beberapa bulan ---------------- */

  // d: { transaksi, pindah, penyesuaian, bukuKas }. bukuKas: peta sakelar "Hitung di buku kas" per id dompet.
  // Pemasukan dan pengeluaran hanya dari dompet buku kas, sama dengan Ringkasan bulanan. ubahBk dan ubahLuar:
  // perubahan saldo semua dompet di dalam dan di luar buku kas, termasuk pindah dan penyesuaian saldo.
  // sampai: catatan sesudah tanggal ini tidak dihitung (kosong = semua).
  function rekapBulanan(d, sampai) {
    var rekap = {};
    function dalam(id) { return d.bukuKas[id] !== false; }
    function ubah(r, id, n) { r[dalam(id) ? 'ubahBk' : 'ubahLuar'] += n; }
    function tiap(daftar, fn) {
      daftar.forEach(function (x) {
        if (sampai && x.tanggal > sampai) return;
        var k = kunciBulan(x.tanggal);
        fn(rekap[k] || (rekap[k] = { bulan: k, masuk: 0, keluar: 0, sisih: 0, ambil: 0, ubahBk: 0, ubahLuar: 0 }), x);
      });
    }
    tiap(d.transaksi, function (r, t) {
      var masuk = t.jenis === 'masuk';
      if (dalam(t.dompetId)) r[masuk ? 'masuk' : 'keluar'] += t.nominal;
      ubah(r, t.dompetId, masuk ? t.nominal : -t.nominal);
    });
    tiap(d.pindah, function (r, p) {
      var a = dalam(p.dari), b = dalam(p.ke);
      if (a && !b) r.sisih += p.nominal;
      if (!a && b) r.ambil += p.nominal;
      ubah(r, p.dari, -p.nominal);
      ubah(r, p.ke, p.nominal);
    });
    tiap(d.penyesuaian, function (r, x) { ubah(r, x.dompetId, x.selisih); });
    return rekap;
  }

  // sisa = pemasukan − pengeluaran. sisaBk = yang masih di buku kas sesudah menyisihkan ("Sisa di buku kas" di Ringkasan).
  function lengkapiRekap(r) {
    r.sisa = r.masuk - r.keluar;
    r.sisaBk = r.sisa - r.sisih + r.ambil;
    return r;
  }

  // Sebanyak "jumlah" bulan sampai bulan berjalan, urut dari yang paling lama. Bulan sebelum catatan pertama: ada = false.
  // total: total semua dompet di akhir bulan itu, dihitung mundur dari total sekarang, jadi bulan berjalan sama dengan Beranda.
  // Saldo awal dompet ikut sejak bulan pertama karena uangnya memang sudah ada, hanya belum dicatat.
  function trenBulanan(d, hariIniISO, jumlah, totalKini) {
    var kini = kunciBulan(hariIniISO), rekap = rekapBulanan(d), kunci = Object.keys(rekap).sort(), hasil = [], total = totalKini, i, r;
    for (i = 0; i < jumlah; i++) {
      var k = tambahBulan(kini, -i);
      r = rekap[k] || { bulan: k, masuk: 0, keluar: 0, sisih: 0, ambil: 0, ubahBk: 0, ubahLuar: 0 };
      r.ada = kunci.length > 0 && k >= kunci[0];
      r.total = r.ada ? total : null;
      total -= r.ubahBk + r.ubahLuar;
      // Catatan bertanggal sesudah bulan ini sudah masuk total di Beranda, jadi dihitung ke bulan berjalan.
      if (i === 0) kunci.forEach(function (b) { if (b > kini) total -= rekap[b].ubahBk + rekap[b].ubahLuar; });
      hasil.unshift(lengkapiRekap(r));
    }
    return hasil;
  }

  // Bulan sebelumnya sebagai pembanding. Bulan berjalan dibandingkan sampai tanggal yang sama supaya adil:
  // 1–22 Desember dengan 1–22 November. sampai: tanggal batasnya, 0 bila sebulan penuh. null bila bulan itu tanpa catatan.
  // mulai: terisi bila bulan itu baru dicatat sesudah tanggal 10, jadi belum pantas dijadikan pembanding.
  function bulanPembanding(d, bulan, hariIniISO) {
    var lalu = tambahBulan(bulan, -1), hari = Number(hariIniISO.slice(8)), akhir = jumlahHariBulan(lalu);
    var sebagian = bulan === kunciBulan(hariIniISO) && hari < jumlahHariBulan(bulan) && hari < akhir;
    if (!rekapBulanan(d)[lalu]) return null;
    var r = rekapBulanan(d, sebagian ? tanggalDalamBulan(lalu, hari) : null)[lalu] || { bulan: lalu, masuk: 0, keluar: 0, sisih: 0, ambil: 0, ubahBk: 0, ubahLuar: 0 };
    var pertama = [d.transaksi, d.pindah, d.penyesuaian].reduce(function (a, b) { return a.concat(b); }, [])
      .reduce(function (a, x) { return !a || x.tanggal < a ? x.tanggal : a; }, '');
    r.sampai = sebagian ? hari : 0;
    r.mulai = kunciBulan(pertama) === lalu && Number(pertama.slice(8)) > TANGGAL_MULAI_PENUH ? Number(pertama.slice(8)) : 0;
    return lengkapiRekap(r);
  }

  function median(nilai) {
    var v = nilai.slice().sort(function (a, b) { return a - b; }), n = v.length;
    return n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2;
  }

  // Arah beberapa bulan. titik: [{ x: urutan bulan, y: nominal }], dasar: nominal pembanding untuk menilai besar kecilnya.
  // Memakai median kemiringan semua pasangan bulan (Theil-Sen), jadi satu bulan yang tidak biasa (Lebaran, biaya kuliah)
  // tidak membalik arahnya. naik/turun: berubah minimal 10% dari dasar dan sebagian besar pasangan bulannya searah.
  // stabil: rata-rata simpangannya paling banyak 10%. Selain itu berubah-ubah. Kurang dari 3 bulan: null.
  function arahTren(titik, dasar) {
    var n = titik.length, miring = [], searah = 0;
    if (n < 3 || !(dasar > 0)) return null;
    for (var i = 0; i < n; i++) {
      for (var j = i + 1; j < n; j++) {
        var m = (titik[j].y - titik[i].y) / (titik[j].x - titik[i].x);
        miring.push(m);
        searah += m > 0 ? 1 : m < 0 ? -1 : 0;
      }
    }
    var perBulan = median(miring), ubah = perBulan * (titik[n - 1].x - titik[0].x) / dasar;
    var tengah = median(titik.map(function (t) { return t.y; }));
    var simpangan = titik.reduce(function (a, t) { return a + Math.abs(t.y - tengah); }, 0) / n / dasar;
    var arah = Math.abs(ubah) >= 0.1 && ubah * searah > 0 && Math.abs(searah) / miring.length >= 0.4 ? (ubah > 0 ? 'naik' : 'turun')
      : simpangan <= 0.1 ? 'stabil' : 'berubah';
    return { arah: arah, perBulan: bulat(perBulan) };
  }

  // Rata-rata dan arah pemasukan, pengeluaran, dan sisa dari bulan penuh terakhir (bulan berjalan tidak ikut).
  // Bulan pertama yang baru dicatat sesudah tanggal 10 dan bulan tanpa catatan dilewati karena angkanya tidak mewakili.
  function arahKeuangan(d, hariIniISO, jumlah) {
    var kini = kunciBulan(hariIniISO), rekap = rekapBulanan(d), pertama = '', bulan = [];
    d.transaksi.forEach(function (t) { if (d.bukuKas[t.dompetId] !== false && (!pertama || t.tanggal < pertama)) pertama = t.tanggal; });
    for (var i = jumlah; i >= 1; i--) {
      var k = tambahBulan(kini, -i), r = rekap[k];
      if (!r || !(r.masuk || r.keluar) || (kunciBulan(pertama) === k && Number(pertama.slice(8)) > TANGGAL_MULAI_PENUH)) continue;
      bulan.push({ x: jumlah - i, r: lengkapiRekap(r) });
    }
    function rata(kunci) { return bulan.length ? bulat(bulan.reduce(function (a, b) { return a + b.r[kunci]; }, 0) / bulan.length) : 0; }
    function nilai(kunci, dasar) {
      var a = arahTren(bulan.map(function (b) { return { x: b.x, y: b.r[kunci] }; }), dasar);
      return { rata: rata(kunci), arah: a ? a.arah : null, perBulan: a ? a.perBulan : 0 };
    }
    return {
      bulan: bulan.map(function (b) { return b.r; }),
      masuk: nilai('masuk', rata('masuk')), keluar: nilai('keluar', rata('keluar')), sisa: nilai('sisa', rata('masuk'))
    };
  }

  // Garis bantu grafik di angka yang enak dibaca (0, 2,5 jt, 5 jt), selalu memuat nol.
  function skalaRapi(min, maks, garis) {
    min = Math.min(0, min);
    maks = Math.max(0, maks);
    if (maks === min) maks = 100000;
    var kasar = (maks - min) / garis, pangkat = Math.pow(10, Math.floor(Math.log(kasar) / Math.LN10 + 1e-9));
    var langkah = pangkat * [1, 2, 2.5, 5, 10].filter(function (k) { return k * pangkat >= kasar * (1 - 1e-9); })[0];
    var bawah = Math.floor(min / langkah + 1e-9), atas = Math.ceil(maks / langkah - 1e-9), nilai = [];
    for (var i = bawah; i <= atas; i++) nilai.push(bulat(i * langkah));
    return { min: nilai[0], maks: nilai[nilai.length - 1], nilai: nilai };
  }

  // Pengeluaran per tanggal: { "2026-12-17": 991000 }.
  function pengeluaranHarian(transaksi) {
    var h = {};
    transaksi.forEach(function (t) { if (t.jenis === 'keluar') h[t.tanggal] = (h[t.tanggal] || 0) + t.nominal; });
    return h;
  }

  // Tiga batas warna kalender pengeluaran, mengikuti kebiasaan belanja 12 bulan terakhir: kira-kira 40% hari berbelanja
  // di bawah batas pertama, 70% di bawah batas kedua, dan 90% di bawah batas ketiga, dibulatkan ke angka yang enak dibaca.
  var ANGKA_RAPI = [1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10, 15, 20, 25, 30, 40, 50];
  function batasKalender(harian, hariIniISO) {
    var mulai = tambahBulan(kunciBulan(hariIniISO), -11) + '-01';
    var v = Object.keys(harian).filter(function (t) { return t >= mulai && t <= hariIniISO && harian[t] > 0; })
      .map(function (t) { return harian[t]; }).sort(function (a, b) { return a - b; });
    if (v.length < 8) return [50000, 150000, 500000]; // belum cukup data untuk mengenali kebiasaannya
    // Angka rapi terdekat yang lebih besar dari batas sebelumnya.
    function rapi(n, sebelum) {
      var pangkat = Math.pow(10, Math.floor(Math.log(Math.max(n, 1000)) / Math.LN10 + 1e-9));
      return ANGKA_RAPI.map(function (k) { return bulat(k * pangkat); }).filter(function (x) { return x > sebelum; })
        .reduce(function (a, x) { return Math.abs(x - n) < Math.abs(a - n) ? x : a; });
    }
    var batas = [];
    [0.4, 0.7, 0.9].forEach(function (q) {
      var i = (v.length - 1) * q, a = Math.floor(i);
      batas.push(rapi(v[a] + (v[Math.ceil(i)] - v[a]) * (i - a), batas.length ? batas[batas.length - 1] : 0));
    });
    return batas;
  }

  root.BP_HITUNG = {
    MAKS_NOMINAL: MAKS_NOMINAL,
    bulat: bulat, formatAngka: formatAngka, formatRupiah: formatRupiah, formatRingkas: formatRingkas,
    parseAngka: parseAngka, parseDesimal: parseDesimal, formatPersen: formatPersen, formatPersenBatas: formatPersenBatas,
    BULAN: BULAN, BULAN_PENDEK: BULAN_PENDEK, HARI: HARI, BULAN_HIJRIAH: BULAN_HIJRIAH,
    keISO: keISO, validISO: validISO, tambahHari: tambahHari, selisihHari: selisihHari,
    kunciBulan: kunciBulan, tambahBulan: tambahBulan, jumlahHariBulan: jumlahHariBulan,
    tanggalDalamBulan: tanggalDalamBulan, namaBulan: namaBulan, namaBulanSaja: namaBulanSaja,
    formatTanggal: formatTanggal,
    hijriah: hijriah, hijriahTabular: hijriahTabular, formatHijriah: formatHijriah,
    cariTanggalHijriah: cariTanggalHijriah, akhirHaul: akhirHaul,
    dukungUmmAlQura: function () { siapkanUQ(); return dukungUQ; },
    dalamBulan: dalamBulan, ringkasBulan: ringkasBulan, saldoTercatat: saldoTercatat, arusKas: arusKas,
    alokasi: alokasi, bagianPersen: bagianPersen, rataPengeluaranBulanan: rataPengeluaranBulanan, targetDanaDarurat: targetDanaDarurat,
    totalDanaDarurat: totalDanaDarurat, progres: progres,
    nisabPada: nisabPada, zakatPenghasilanBulan: zakatPenghasilanBulan, zakatPenghasilanTahun: zakatPenghasilanTahun,
    statusHaul: statusHaul, zakatFitrah: zakatFitrah, jadwalFitrah: jadwalFitrah,
    nilaiMasaDepan: nilaiMasaDepan, simulasiPensiun: simulasiPensiun,
    totalTagihan: totalTagihan, bagiRata: bagiRata,
    trenBulanan: trenBulanan, bulanPembanding: bulanPembanding, arahTren: arahTren, arahKeuangan: arahKeuangan,
    skalaRapi: skalaRapi, pengeluaranHarian: pengeluaranHarian, batasKalender: batasKalender
  };
})(typeof window !== 'undefined' ? window : globalThis);
