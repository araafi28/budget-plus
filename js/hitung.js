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
  function formatRingkas(n) {
    var v = Math.abs(bulat(n));
    var tanda = n < 0 ? '−' : '';
    function d(x) { return (Math.round(x * 10) / 10).toString().replace('.', ','); }
    if (v >= 1e12) return tanda + 'Rp' + d(v / 1e12) + ' T';
    if (v >= 1e9) return tanda + 'Rp' + d(v / 1e9) + ' M';
    if (v >= 1e6) return tanda + 'Rp' + d(v / 1e6) + ' jt';
    if (v >= 1e3) return tanda + 'Rp' + d(v / 1e3) + ' rb';
    return tanda + 'Rp' + v;
  }

  // Ambil angka bulat dari isian ("Rp8.000.000" -> 8000000).
  function parseAngka(teks) {
    var d = String(teks == null ? '' : teks).replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '');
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

  // persen: { kebutuhan, danaDarurat, pensiun, zakatInfak } (pecahan, total 1)
  function alokasi(pendapatan, persen) {
    var p = PAR();
    var pos = p.alokasi.pos.map(function (x) {
      var pr = persen && persen[x.kunci] != null ? persen[x.kunci] : x.persen;
      return { kunci: x.kunci, label: x.label, persen: pr, nominal: Math.floor(pendapatan * pr), warna: x.warna, ket: x.ket };
    });
    // Selisih pembulatan masuk ke pos kebutuhan agar total sama persis.
    var total = pos.reduce(function (a, x) { return a + x.nominal; }, 0);
    var sumPersen = pos.reduce(function (a, x) { return a + x.persen; }, 0);
    if (Math.abs(sumPersen - 1) < 1e-6) pos[0].nominal += pendapatan - total;
    var zakat = pendapatan >= p.zakat.nisabBulanan ? bulat(pendapatan * p.zakat.tarif) : 0;
    var posZakat = pos[3];
    posZakat.zakat = Math.min(zakat, posZakat.nominal);
    posZakat.infak = posZakat.nominal - posZakat.zakat;
    return pos;
  }

  /* ---------------- Dana darurat ---------------- */

  // Rata-rata pengeluaran bulanan dari bulan-bulan lengkap terakhir yang ada datanya.
  function rataPengeluaranBulanan(transaksi, hariIniISO, jumlahBulan) {
    jumlahBulan = jumlahBulan || PAR().danaDarurat.bulanRataRata;
    var kini = kunciBulan(hariIniISO);
    var bulanAda = {};
    transaksi.forEach(function (t) {
      if (t.jenis === 'keluar' && t.tanggal.slice(0, 7) < kini) bulanAda[t.tanggal.slice(0, 7)] = (bulanAda[t.tanggal.slice(0, 7)] || 0) + t.nominal;
    });
    var kunci = Object.keys(bulanAda).sort().reverse().slice(0, jumlahBulan);
    if (!kunci.length) {
      // Belum ada bulan lengkap: pakai bulan berjalan sebagai perkiraan.
      var berjalan = jumlah(dalamBulan(transaksi, kini), 'keluar');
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

  function totalDanaDarurat(setoran) {
    return setoran.reduce(function (a, s) { return a + (s.jenis === 'tarik' ? -s.nominal : s.nominal); }, 0);
  }

  function progres(nilai, target) {
    if (!target || target <= 0) return 0;
    return Math.max(0, nilai / target);
  }

  /* ---------------- Zakat ---------------- */

  function zakatPenghasilanBulan(penghasilan) {
    var z = PAR().zakat;
    var wajib = penghasilan >= z.nisabBulanan;
    return { penghasilan: penghasilan, nisab: z.nisabBulanan, wajib: wajib, zakat: wajib ? bulat(penghasilan * z.tarif) : 0, tarif: z.tarif };
  }

  // Akhir periode Januari–Desember.
  function zakatPenghasilanTahun(totalSetahun, sudahDibayar) {
    var z = PAR().zakat;
    var wajib = totalSetahun >= z.nisabTahunan;
    var zakatSetahun = wajib ? bulat(totalSetahun * z.tarif) : 0;
    return {
      total: totalSetahun, nisab: z.nisabTahunan, wajib: wajib, zakatSetahun: zakatSetahun,
      sudahDibayar: sudahDibayar, kekurangan: Math.max(0, zakatSetahun - sudahDibayar)
    };
  }

  // catatan: [{ tanggal, saldo }] saldo total simpanan tercatat.
  // Haul dimulai saat saldo mencapai nisab, dimulai ulang bila saldo turun
  // di bawah nisab, dan selesai setelah satu tahun Hijriah.
  function statusHaul(catatan, hariIniISO) {
    var nisab = PAR().zakat.nisabTahunan;
    var tarif = PAR().zakat.tarif;
    var rek = catatan.filter(function (c) { return validISO(c.tanggal) && c.tanggal <= hariIniISO; })
      .slice().sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : 0; });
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
        selesai.push({ mulai: mulai, akhir: akhir, saldoAkhir: saldoAkhir, zakat: bulat(saldoAkhir * tarif) });
        mulai = saldoAkhir >= nisab ? akhir : null;
      }
    }
    for (var i = 0; i < rek.length; i++) {
      var r = rek[i];
      tutupHaulSampai(r.tanggal);
      if (mulai && r.saldo < nisab) mulai = null;
      if (!mulai && r.saldo >= nisab) mulai = r.tanggal;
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

  // Idulfitri (1 Syawal) untuk tahun Hijriah yang sedang/akan berjalan.
  function jadwalFitrah(hariIniISO) {
    var h = hijriah(hariIniISO);
    var tahun = h.m >= 10 && !(h.m === 10 && h.d === 1) ? h.y + 1 : h.y;
    var param = PAR().zakat.idulfitri[String(tahun)];
    var idul = param ? param.tanggal : cariTanggalHijriah(tahun, 10, 1, tambahHari(hariIniISO, -1));
    var ramadan = cariTanggalHijriah(tahun, 9, 1, tambahHari(idul, -40));
    var pengingat = tambahHari(idul, -PAR().zakat.pengingatFitrahHariSebelum);
    return {
      tahunHijriah: tahun, idulfitri: idul, awalRamadan: ramadan, pengingat: pengingat,
      keterangan: param ? param.keterangan : 'Tanggal dihitung dari kalender Umm al-Qura; tanggal resmi pemerintah bisa berbeda satu hari.',
      dalamMasaPengingat: hariIniISO >= ramadan && hariIniISO <= idul,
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

  root.BP_HITUNG = {
    MAKS_NOMINAL: MAKS_NOMINAL,
    bulat: bulat, formatAngka: formatAngka, formatRupiah: formatRupiah, formatRingkas: formatRingkas,
    parseAngka: parseAngka, parseDesimal: parseDesimal, formatPersen: formatPersen,
    BULAN: BULAN, BULAN_PENDEK: BULAN_PENDEK, HARI: HARI, BULAN_HIJRIAH: BULAN_HIJRIAH,
    keISO: keISO, validISO: validISO, tambahHari: tambahHari, selisihHari: selisihHari,
    kunciBulan: kunciBulan, tambahBulan: tambahBulan, jumlahHariBulan: jumlahHariBulan,
    tanggalDalamBulan: tanggalDalamBulan, namaBulan: namaBulan, namaBulanSaja: namaBulanSaja,
    formatTanggal: formatTanggal,
    hijriah: hijriah, hijriahTabular: hijriahTabular, formatHijriah: formatHijriah,
    cariTanggalHijriah: cariTanggalHijriah, akhirHaul: akhirHaul,
    dukungUmmAlQura: function () { siapkanUQ(); return dukungUQ; },
    dalamBulan: dalamBulan, ringkasBulan: ringkasBulan, saldoTercatat: saldoTercatat, arusKas: arusKas,
    alokasi: alokasi, rataPengeluaranBulanan: rataPengeluaranBulanan, targetDanaDarurat: targetDanaDarurat,
    totalDanaDarurat: totalDanaDarurat, progres: progres,
    zakatPenghasilanBulan: zakatPenghasilanBulan, zakatPenghasilanTahun: zakatPenghasilanTahun,
    statusHaul: statusHaul, zakatFitrah: zakatFitrah, jadwalFitrah: jadwalFitrah,
    nilaiMasaDepan: nilaiMasaDepan, simulasiPensiun: simulasiPensiun,
    totalTagihan: totalTagihan, bagiRata: bagiRata
  };
})(typeof window !== 'undefined' ? window : globalThis);
