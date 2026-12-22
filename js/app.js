/*
 * Budget+ · inti aplikasi
 * Data, penyimpanan di browser (localStorage), navigasi, tema, pengingat,
 * dan potongan tampilan yang dipakai banyak layar. Layar-layar ada di halaman.js.
 */
(function () {
  'use strict';

  var H = window.BP_HITUNG, PAR = window.BP_PARAMETER, ikon = window.BP_IKON;
  var KUNCI = 'budgetplus.data.v1';
  var BP = window.BP = { H: H, PAR: PAR, ikon: ikon, halaman: {}, aksi: {}, form: {}, saatKetik: {}, saatGanti: {}, ui: {} };

  /* ================= Util ================= */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function hariIni() { return H.keISO(new Date()); }
  BP.esc = esc;
  BP.uid = uid;
  BP.hariIni = hariIni;
  BP.bulanIni = function () { return hariIni().slice(0, 7); };
  BP.rp = H.formatRupiah;

  /* Dompet: 28 ikon dan 8 warna pilihan pengguna (sama dengan layar F-04 di Figma).
     Ikon dan warna hanya penanda; tidak mengubah cara saldo dihitung. */
  BP.IKON_DOMPET = [
    ['dompet', 'Dompet'], ['tunai', 'Tunai'], ['bank', 'Bank'], ['ponsel', 'Ponsel'], ['celengan', 'Celengan'], ['grafik', 'Investasi'],
    ['kartu', 'Kartu'], ['emas', 'Emas'], ['toko', 'Usaha'], ['belanja', 'Belanja'], ['makanan', 'Makanan'], ['bensin', 'Bensin'],
    ['listrik', 'Tagihan listrik'], ['rumah', 'Rumah'], ['motor', 'Motor'], ['pesawat', 'Liburan'], ['toga', 'Pendidikan'], ['gawai', 'Gawai'],
    ['cincin', 'Pernikahan'], ['anak', 'Anak'], ['keluarga', 'Keluarga'], ['hewan', 'Hewan peliharaan'], ['hati', 'Sedekah'], ['hadiah', 'Hadiah'],
    ['masjid', 'Masjid'], ['zakat', 'Zakat'], ['kabah', 'Umrah dan haji'], ['bintang', 'Lainnya']
  ];
  BP.WARNA_DOMPET = [
    ['hijau', 'Hijau'], ['biru', 'Biru'], ['ungu', 'Ungu'], ['merah-muda', 'Merah muda'],
    ['merah', 'Merah'], ['oranye', 'Oranye'], ['kuning', 'Kuning'], ['abu', 'Abu-abu']
  ];
  var IKON_OK = {}, WARNA_OK = {};
  BP.IKON_DOMPET.forEach(function (x) { IKON_OK[x[0]] = true; });
  BP.WARNA_DOMPET.forEach(function (x) { WARNA_OK[x[0]] = true; });
  var ID_TUNAI = 'dompet-utama';

  /* ================= Data ================= */

  // Format data versi 2 (9 Des 2026): ditambah dompet, pindah antardompet, penyesuaian saldo, dan tujuan.
  // Data versi 1 dipindahkan otomatis oleh normalisasi(): semua catatan lama masuk ke dompet Tunai.
  function dompetTunai(tanggal) {
    return { id: ID_TUNAI, nama: 'Tunai', ikon: 'tunai', warna: 'hijau', bukuKas: true, saldoAwal: 0, dibuat: tanggal || hariIni(), arsip: null, dihapus: null, urut: 0 };
  }

  function dataAwal() {
    return {
      versi: 2,
      dibuat: new Date().toISOString(),
      profil: { nama: '', usia: null, usiaPensiun: PAR.pensiun.usiaPensiunBawaan, status: 'lajang', anggotaKeluarga: 1, selesai: false },
      dompet: [dompetTunai()],
      transaksi: [],
      pindah: [],
      penyesuaian: [],
      tujuan: [],
      jadwal: [],
      konfirmasi: {},
      alokasi: [],
      danaDarurat: { setoran: [], pengeluaranManual: null, dompetId: null },
      zakat: { riwayat: [], simpanan: [], fitrahPerJiwa: null },
      pensiun: { setoran: null, target: null, imbal: null, dompetId: null },
      splitBill: [],
      academy: { dibaca: [], kuis: {} },
      pengaturan: { tema: 'otomatis', autoCatat: true, autoCatatJeda: null, pengingatHarian: true, pengingatCadangan: true, terakhirCadang: null, pahamData: false, contoh: false, dompetTerakhir: null }
    };
  }
  BP.dataAwal = dataAwal;

  function str(v, maks) { return typeof v === 'string' ? v.slice(0, maks || 200) : ''; }
  function bil(v) { var n = Number(v); return isFinite(n) ? n : NaN; }
  function nom(v) { var n = Math.round(bil(v)); return n > 0 ? Math.min(n, H.MAKS_NOMINAL) : 0; }
  function intAntara(v, min, maks, bawaan) { var n = Math.round(bil(v)); return isFinite(n) && n >= min && n <= maks ? n : bawaan; }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function tgl(v) { return H.validISO(v) ? v : null; }

  function normPersen(p) {
    if (!p || typeof p !== 'object') return null;
    var o = {}, total = 0, ok = true;
    PAR.alokasi.pos.forEach(function (x) {
      var v = bil(p[x.kunci]);
      if (!isFinite(v) || v < 0 || v > 1) ok = false;
      o[x.kunci] = v; total += v;
    });
    return ok && Math.abs(total - 1) < 0.0001 ? o : null;
  }

  function rupiahBertanda(v) {
    var n = Math.round(bil(v));
    return isFinite(n) ? Math.max(-H.MAKS_NOMINAL, Math.min(H.MAKS_NOMINAL, n)) : 0;
  }
  function kunciBulanOk(v) { return typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v) ? v : null; }

  // Merapikan data dari penyimpanan atau berkas cadangan. Isian yang rusak dibuang.
  function normalisasi(d) {
    var a = dataAwal();
    if (!d || typeof d !== 'object') return a;
    a.dibuat = str(d.dibuat, 40) || a.dibuat;
    var p = d.profil || {};
    a.profil = {
      nama: str(p.nama, 40).trim(),
      usia: p.usia == null || p.usia === '' ? null : intAntara(p.usia, 10, 100, null),
      usiaPensiun: intAntara(p.usiaPensiun, 30, 100, PAR.pensiun.usiaPensiunBawaan),
      status: PAR.danaDarurat.status[p.status] ? p.status : 'lajang',
      anggotaKeluarga: intAntara(p.anggotaKeluarga, 1, 50, 1),
      selesai: !!p.selesai
    };

    // Dompet lebih dulu, karena transaksi, jadwal, pindah, dan tujuan menunjuk ke dompet.
    var adaId = {};
    a.dompet = arr(d.dompet).map(function (w, i) {
      if (!w || typeof w !== 'object') return null;
      var id = str(w.id, 40);
      if (!id || adaId[id]) return null;
      adaId[id] = true;
      return {
        id: id, nama: str(w.nama, 30).trim() || 'Dompet',
        ikon: IKON_OK[w.ikon] ? w.ikon : 'dompet', warna: WARNA_OK[w.warna] ? w.warna : 'hijau',
        bukuKas: w.bukuKas !== false, saldoAwal: rupiahBertanda(w.saldoAwal),
        dibuat: tgl(w.dibuat) || hariIni(), arsip: tgl(w.arsip), dihapus: tgl(w.dihapus), urut: intAntara(w.urut, 0, 9999, i)
      };
    }).filter(Boolean).slice(0, 300);
    var tersedia = a.dompet.filter(function (w) { return !w.dihapus; });
    if (!tersedia.length) {
      // Data versi 1 (sebelum ada dompet): semua catatan lama masuk ke satu dompet Tunai.
      var awal = arr(d.transaksi).reduce(function (m, t) { var x = t && tgl(t.tanggal); return x && (!m || x < m) ? x : m; }, null);
      var tunai = dompetTunai(awal);
      if (adaId[tunai.id]) tunai.id = ID_TUNAI + '-' + uid();
      adaId[tunai.id] = true;
      a.dompet.unshift(tunai);
      tersedia = [tunai];
    }
    // Harus ada minimal satu dompet aktif (tidak diarsipkan) supaya Catat selalu punya pilihan.
    if (!tersedia.some(function (w) { return !w.arsip; })) tersedia[0].arsip = null;
    var aktifUrut = tersedia.filter(function (w) { return !w.arsip; }).sort(function (x, y) { return x.urut - y.urut; });
    var idBawaan = (aktifUrut.filter(function (w) { return w.bukuKas; })[0] || aktifUrut[0]).id;
    var adaAktif = {};
    tersedia.forEach(function (w) { adaAktif[w.id] = true; });
    function idDompet(v) { return adaId[v] ? v : idBawaan; }
    function idDompetAda(v) { return adaAktif[v] ? v : null; }

    a.transaksi = arr(d.transaksi).map(function (t) {
      if (!t || typeof t !== 'object') return null;
      return {
        id: str(t.id, 40) || uid(),
        jenis: t.jenis === 'masuk' || t.jenis === 'keluar' ? t.jenis : null,
        nominal: nom(t.nominal), kategori: str(t.kategori, 30) || 'Lainnya', tanggal: tgl(t.tanggal),
        catatan: str(t.catatan, 120), sumber: str(t.sumber, 12) || 'manual',
        jadwalId: str(t.jadwalId, 40) || null, splitId: str(t.splitId, 40) || null, zakatId: str(t.zakatId, 40) || null,
        dompetId: idDompet(t.dompetId),
        dibuat: bil(t.dibuat) || 0
      };
    }).filter(function (t) { return t && t.jenis && t.nominal > 0 && t.tanggal; });
    a.pindah = arr(d.pindah).map(function (x) {
      if (!x || typeof x !== 'object') return null;
      return {
        id: str(x.id, 40) || uid(), dari: str(x.dari, 40), ke: str(x.ke, 40), nominal: nom(x.nominal), tanggal: tgl(x.tanggal),
        catatan: str(x.catatan, 120), tujuanId: str(x.tujuanId, 40) || null, dibuat: bil(x.dibuat) || 0
      };
    }).filter(function (x) { return x && adaId[x.dari] && adaId[x.ke] && x.dari !== x.ke && x.nominal > 0 && x.tanggal; });
    a.penyesuaian = arr(d.penyesuaian).map(function (x) {
      if (!x || typeof x !== 'object') return null;
      return { id: str(x.id, 40) || uid(), dompetId: str(x.dompetId, 40), selisih: rupiahBertanda(x.selisih), tanggal: tgl(x.tanggal), catatan: str(x.catatan, 120), dibuat: bil(x.dibuat) || 0 };
    }).filter(function (x) { return x && adaId[x.dompetId] && x.selisih !== 0 && x.tanggal; });
    a.tujuan = arr(d.tujuan).map(function (g) {
      if (!g || typeof g !== 'object') return null;
      var k = bil(g.kenaikan);
      var o = {
        id: str(g.id, 40) || uid(), nama: str(g.nama, 40).trim() || 'Tujuan', target: nom(g.target),
        dompetId: idDompetAda(g.dompetId), setoran: nom(g.setoran), hariSetor: intAntara(g.hariSetor, 1, 28, 25),
        kenaikan: isFinite(k) && k > 0 && k <= 50 ? Math.round(k * 10) / 10 : 0,
        mode: g.mode === 'tanggal' ? 'tanggal' : 'setoran', bulanTarget: kunciBulanOk(g.bulanTarget),
        otomatis: !!g.otomatis, dariDompetId: idDompetAda(g.dariDompetId),
        dilewati: arr(g.dilewati).filter(kunciBulanOk).slice(-60),
        status: g.status === 'tercapai' || g.status === 'batal' ? g.status : 'berjalan',
        selesai: tgl(g.selesai), terkumpulSelesai: g.terkumpulSelesai == null ? null : nom(g.terkumpulSelesai),
        dibuat: tgl(g.dibuat) || hariIni()
      };
      // Target ditulis menurut harga pada tanggal ini; kenaikan harga dihitung sejak tanggal ini.
      o.targetSejak = tgl(g.targetSejak) || o.dibuat;
      if (o.mode === 'tanggal' && !o.bulanTarget) o.mode = 'setoran';
      if (o.otomatis && !o.dariDompetId) o.otomatis = false;
      return o;
    }).filter(function (g) { return g && g.target > 0; }).slice(0, 200);
    a.jadwal = arr(d.jadwal).map(function (j) {
      if (!j || typeof j !== 'object') return null;
      return {
        id: str(j.id, 40) || uid(), nama: str(j.nama, 40) || 'Transaksi rutin',
        jenis: j.jenis === 'masuk' ? 'masuk' : 'keluar', nominal: nom(j.nominal), kategori: str(j.kategori, 30) || 'Lainnya',
        hari: intAntara(j.hari, 1, 31, 1), mulai: tgl(j.mulai) || hariIni(), aktif: j.aktif !== false, ingatkan: !!j.ingatkan,
        jedaSejak: j.aktif !== false ? null : tgl(j.jedaSejak),
        dompetId: idDompetAda(j.dompetId) || idBawaan
      };
    }).filter(function (j) { return j && j.nominal > 0; });
    a.konfirmasi = {};
    if (d.konfirmasi && typeof d.konfirmasi === 'object') {
      Object.keys(d.konfirmasi).slice(0, 5000).forEach(function (k) {
        var v = d.konfirmasi[k];
        if (v && typeof v === 'object') a.konfirmasi[str(k, 90)] = { status: v.status === 'dilewati' ? 'dilewati' : 'dikonfirmasi', trxId: str(v.trxId, 40) || null };
      });
    }
    a.alokasi = arr(d.alokasi).map(function (x) {
      if (!x || typeof x !== 'object') return null;
      return { id: str(x.id, 40) || uid(), trxId: str(x.trxId, 40), pendapatan: nom(x.pendapatan), persen: normPersen(x.persen), disetujui: tgl(x.disetujui) || hariIni() };
    }).filter(function (x) { return x && x.trxId && x.pendapatan > 0 && x.persen; });
    var dd = d.danaDarurat || {};
    a.danaDarurat = {
      setoran: arr(dd.setoran).map(function (s) {
        if (!s || typeof s !== 'object') return null;
        return {
          id: str(s.id, 40) || uid(), jenis: s.jenis === 'tarik' ? 'tarik' : 'setor', nominal: nom(s.nominal), tanggal: tgl(s.tanggal), catatan: str(s.catatan, 120),
          // Terisi bila catatan ini sudah menjadi saldo sebuah dompet, jadi tidak dihitung dua kali.
          dompetId: adaId[s.dompetId] ? s.dompetId : null
        };
      }).filter(function (s) { return s && s.nominal > 0 && s.tanggal; }),
      pengeluaranManual: nom(dd.pengeluaranManual) || null,
      dompetId: idDompetAda(dd.dompetId)
    };
    // Data sebelum versi ini: dompet dana darurat yang saldo awalnya sama dengan jumlah catatan setoran memang dibuat dari catatan itu.
    var wDD = a.dompet.filter(function (w) { return w.id === a.danaDarurat.dompetId; })[0], setoranDD = a.danaDarurat.setoran;
    if (wDD && wDD.saldoAwal > 0 && wDD.saldoAwal === H.totalDanaDarurat(setoranDD) && !setoranDD.some(function (s) { return s.dompetId; })) {
      setoranDD.forEach(function (s) { s.dompetId = wDD.id; });
    }
    var z = d.zakat || {};
    a.zakat = {
      riwayat: arr(z.riwayat).map(function (r) {
        if (!r || typeof r !== 'object') return null;
        return {
          id: str(r.id, 40) || uid(),
          jenis: ['penghasilan', 'penghasilan-tahunan', 'simpanan', 'fitrah'].indexOf(r.jenis) >= 0 ? r.jenis : null,
          periode: str(r.periode, 20), label: str(r.label, 80), nominal: nom(r.nominal), tanggal: tgl(r.tanggal),
          kanal: str(r.kanal, 30) || PAR.zakat.kanal[0], catatan: str(r.catatan, 120), trxId: str(r.trxId, 40) || null,
          haulMulai: tgl(r.haulMulai) // khusus zakat simpanan: awal haul yang dibayar
        };
      }).filter(function (r) { return r && r.jenis && r.nominal > 0 && r.tanggal; }),
      simpanan: arr(z.simpanan).map(function (s) {
        if (!s || typeof s !== 'object') return null;
        var saldo = Math.round(bil(s.saldo));
        return { id: str(s.id, 40) || uid(), tanggal: tgl(s.tanggal), saldo: isFinite(saldo) && saldo >= 0 ? Math.min(saldo, H.MAKS_NOMINAL) : -1, catatan: str(s.catatan, 120) };
      }).filter(function (s) { return s && s.tanggal && s.saldo >= 0; }),
      fitrahPerJiwa: nom(z.fitrahPerJiwa) || null
    };
    var ps = d.pensiun || {};
    var imbal = bil(ps.imbal);
    a.pensiun = { setoran: nom(ps.setoran) || null, target: nom(ps.target) || null, imbal: isFinite(imbal) && imbal >= 0 && imbal <= 30 ? imbal : null, dompetId: idDompetAda(ps.dompetId) };
    a.splitBill = arr(d.splitBill).map(function (b) {
      if (!b || typeof b !== 'object') return null;
      return {
        id: str(b.id, 40) || uid(), judul: str(b.judul, 60) || 'Split bill', tanggal: tgl(b.tanggal) || hariIni(),
        subtotal: nom(b.subtotal), pajak: nom(b.pajak), layanan: nom(b.layanan), total: nom(b.total),
        cara: b.cara === 'manual' ? 'manual' : 'rata', bagianSaya: nom(b.bagianSaya), kategori: str(b.kategori, 30) || 'Makanan',
        trxId: str(b.trxId, 40) || null,
        teman: arr(b.teman).map(function (t) {
          if (!t || typeof t !== 'object') return null;
          return { id: str(t.id, 40) || uid(), nama: str(t.nama, 40) || 'Teman', bagian: nom(t.bagian), lunas: !!t.lunas, tanggalLunas: tgl(t.tanggalLunas) };
        }).filter(Boolean).slice(0, 30)
      };
    }).filter(function (b) { return b && b.total > 0; });
    a.academy = { dibaca: arr(d.academy && d.academy.dibaca).filter(function (x) { return typeof x === 'string'; }).slice(0, 50), kuis: {} };
    var kz = d.academy && d.academy.kuis;
    if (kz && typeof kz === 'object') {
      Object.keys(kz).slice(0, 50).forEach(function (k) {
        var v = kz[k];
        if (v && typeof v === 'object') a.academy.kuis[str(k, 40)] = { benar: intAntara(v.benar, 0, 20, 0), total: intAntara(v.total, 1, 20, 1), tanggal: tgl(v.tanggal) };
      });
    }
    var pg = d.pengaturan || {};
    a.pengaturan = {
      tema: pg.tema === 'terang' || pg.tema === 'gelap' ? pg.tema : 'otomatis',
      autoCatat: pg.autoCatat !== false, autoCatatJeda: pg.autoCatat !== false ? null : tgl(pg.autoCatatJeda),
      pengingatHarian: pg.pengingatHarian !== false, pengingatCadangan: pg.pengingatCadangan !== false,
      terakhirCadang: str(pg.terakhirCadang, 40) || null, pahamData: !!pg.pahamData, contoh: !!pg.contoh,
      dompetTerakhir: idDompetAda(pg.dompetTerakhir)
    };
    return a;
  }
  BP.normalisasi = normalisasi;

  BP.penyimpananOk = true;
  // Data yang tidak bisa dibaca dipindahkan ke kunci ini supaya tidak tertimpa penyimpanan berikutnya.
  var KUNCI_RUSAK = KUNCI + '.rusak';
  BP.adaDataRusak = false;
  function muat() {
    var s = null, mentah = null;
    try {
      s = window.localStorage.getItem(KUNCI);
      BP.adaDataRusak = window.localStorage.getItem(KUNCI_RUSAK) !== null;
    } catch (e) { BP.penyimpananOk = false; }
    if (!s) return dataAwal();
    try {
      mentah = JSON.parse(s);
      if (!mentah || typeof mentah !== 'object') throw new Error('bukan data Budget+');
      var d = normalisasi(mentah);
      // Data versi lama langsung disimpan dalam format baru (catatan lama di dompet Tunai), jadi hasil pindahnya tetap.
      if (mentah.versi !== d.versi) {
        try { window.localStorage.setItem(KUNCI, JSON.stringify(d)); } catch (e2) { /* disimpan lagi saat ada perubahan */ }
      }
      return d;
    } catch (e) {
      try {
        window.localStorage.removeItem(KUNCI);
        window.localStorage.setItem(KUNCI_RUSAK, s);
        BP.adaDataRusak = true;
      } catch (e3) {
        try { window.localStorage.setItem(KUNCI, s); } catch (e4) { /* abaikan */ }
      }
      return dataAwal();
    }
  }
  BP.teksDataRusak = function () { try { return window.localStorage.getItem(KUNCI_RUSAK) || ''; } catch (e) { return ''; } };
  BP.buangDataRusak = function () {
    try { window.localStorage.removeItem(KUNCI_RUSAK); } catch (e) { /* abaikan */ }
    BP.adaDataRusak = false;
  };

  var PESAN_GAGAL_SIMPAN = 'Belum tersimpan. Penyimpanan browser penuh atau diblokir.';
  var baruGagal = false;
  // diam: tanpa pesan bila gagal (dipakai setelah cadangan diunduh, supaya pesan unduhnya yang tampil).
  BP.simpan = function (diam) {
    try {
      window.localStorage.setItem(KUNCI, JSON.stringify(BP.data));
      BP.penyimpananOk = true;
      mintaPenyimpananTetap();
      return true;
    } catch (e) {
      BP.penyimpananOk = false;
      if (diam) return false;
      baruGagal = false;
      BP.toast(PESAN_GAGAL_SIMPAN);
      // Pesan berhasil dari tindakan yang sama ("Tersimpan", dan sebagainya) tidak boleh menutupi pesan ini.
      baruGagal = true;
      setTimeout(function () { baruGagal = false; }, 800);
      return false;
    }
  };
  // Peringatan di atas halaman selama data terakhir belum bisa disimpan.
  function peringatanSimpan() {
    if (BP.penyimpananOk) return '';
    var ada = false;
    try { ada = window.localStorage.getItem(KUNCI) !== null; } catch (e) { /* abaikan */ }
    return ada
      ? 'Penyimpanan browser penuh, jadi perubahan terakhir belum tersimpan dan hilang saat halaman ditutup. <button type="button" class="tautan" data-aksi="cadangkan">Unduh cadangan</button> sekarang, lalu kosongkan ruang penyimpanan.'
      : 'Browser ini tidak mengizinkan penyimpanan. Catatan akan hilang saat halaman ditutup. Coba buka di Chrome biasa (bukan mode samaran).';
  }

  BP.hapusSemua = function () {
    try { window.localStorage.removeItem(KUNCI); } catch (e) { /* abaikan */ }
    BP.buangDataRusak();
    BP.data = dataAwal();
  };

  var sudahMintaTetap = false;
  function mintaPenyimpananTetap() {
    if (sudahMintaTetap) return;
    sudahMintaTetap = true;
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* abaikan */ }
  }

  /* ================= Cadangan ================= */

  function unduhTeks(teks, namaBerkas, jenis) {
    var url = URL.createObjectURL(new Blob([teks], { type: jenis }));
    var a = document.createElement('a');
    a.href = url;
    a.download = namaBerkas;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  BP.buatCadangan = function () {
    var isi = { aplikasi: 'Budget+', versiFormat: 2, diekspor: new Date().toISOString(), data: BP.data };
    unduhTeks(JSON.stringify(isi, null, 2), 'budgetplus-cadangan-' + hariIni() + '.json', 'application/json');
    BP.data.pengaturan.terakhirCadang = hariIni();
    BP.simpan(true);
  };
  // Salinan data lama yang tidak bisa dibaca, apa adanya, supaya bisa diperiksa atau diselamatkan.
  BP.unduhDataRusak = function () {
    unduhTeks(BP.teksDataRusak(), 'budgetplus-data-rusak-' + hariIni() + '.txt', 'text/plain');
  };

  // Mengembalikan { ok, data, pesan }
  BP.bacaCadangan = function (teks) {
    var obj;
    try { obj = JSON.parse(teks); } catch (e) { return { ok: false, pesan: 'Berkas tidak bisa dibaca. Pastikan memilih berkas cadangan Budget+ (.json).' }; }
    if (!obj || obj.aplikasi !== 'Budget+' || !obj.data || typeof obj.data !== 'object') {
      return { ok: false, pesan: 'Berkas ini bukan cadangan Budget+.' };
    }
    var d = normalisasi(obj.data);
    d.profil.selesai = true;
    return { ok: true, data: d, diekspor: obj.diekspor };
  };

  /* ================= Contoh data (persona Rafa) ================= */

  BP.isiContoh = function () {
    var d = dataAwal();
    var kini = hariIni(), bIni = kini.slice(0, 7);
    var b1 = H.tambahBulan(bIni, -1), b2 = H.tambahBulan(bIni, -2);
    var hariKe = Number(kini.slice(8, 10));
    d.profil = { nama: 'Rafa', usia: 22, usiaPensiun: 55, status: 'lajang', anggotaKeluarga: 1, selesai: true };
    d.pengaturan.pahamData = true;
    d.pengaturan.contoh = true;
    var mulai = b2 + '-01';
    // Dompet milik Rafa, sama dengan layar F-01 dan F-03 di Figma. Saldo awal dompet buku kas dihitung
    // di bagian akhir supaya saldo hari ini Rp250.000, Rp1.150.000, dan Rp300.000 (buku kas Rp1.700.000).
    var urutDompet = 0;
    function dompet(nama, namaIkon, warna, bukuKas, saldoAwal, arsip) {
      var w = { id: uid(), nama: nama, ikon: namaIkon, warna: warna, bukuKas: bukuKas, saldoAwal: saldoAwal || 0, dibuat: mulai, arsip: arsip || null, dihapus: null, urut: urutDompet++ };
      d.dompet.push(w);
      return w;
    }
    d.dompet = [];
    var wTunai = dompet('Tunai', 'tunai', 'hijau', true);
    var wGaji = dompet('Rekening gaji', 'bank', 'biru', true);
    var wDigital = dompet('Dompet digital', 'ponsel', 'ungu', true);
    var wDarurat = dompet('Dana darurat', 'celengan', 'oranye', false, 1350000);
    var wMotor = dompet('Tabungan motor', 'motor', 'merah-muda', false, 2500000);
    var wLibur = dompet('Tabungan liburan', 'pesawat', 'kuning', false, 1200000);
    var wInvest = dompet('Investasi', 'grafik', 'hijau', false, 400000);
    dompet('Rekening lama', 'bank', 'abu', true, 0, b1 + '-02');
    var W = { t: wTunai, g: wGaji, d: wDigital };
    d.danaDarurat.dompetId = wDarurat.id;
    d.pengaturan.dompetTerakhir = wTunai.id;

    function tujuan(nama, target, w, setoran, otomatis) {
      var g = { id: uid(), nama: nama, target: target, dompetId: w ? w.id : null, setoran: setoran, hariSetor: 25, kenaikan: 0, mode: 'setoran', bulanTarget: null,
        otomatis: !!otomatis, dariDompetId: otomatis ? wGaji.id : null, dilewati: [], status: 'berjalan', selesai: null, terkumpulSelesai: null, dibuat: mulai, targetSejak: mulai };
      d.tujuan.push(g);
      return g;
    }
    var gMotor = tujuan('Motor', 18000000, wMotor, 1000000, true);
    var gLibur = tujuan('Liburan ke Rinjani', 3000000, wLibur, 300000, true);
    var gLaptop = tujuan('Laptop kuliah', 8000000, null, 1000000, false);
    gLaptop.status = 'tercapai';
    gLaptop.selesai = H.tambahBulan(bIni, -4) + '-20';
    gLaptop.terkumpulSelesai = 8000000;
    gLaptop.dibuat = H.tambahBulan(bIni, -12) + '-01';

    function jadwal(nama, jenis, nominal, kategori, hari, ingatkan) {
      var j = { id: uid(), nama: nama, jenis: jenis, nominal: nominal, kategori: kategori, hari: hari, mulai: mulai, aktif: true, ingatkan: !!ingatkan, dompetId: wGaji.id };
      d.jadwal.push(j);
      return j;
    }
    var jGaji = jadwal('Gaji', 'masuk', 8000000, 'Gaji', 1);
    var jListrik = jadwal('Listrik', 'keluar', 350000, 'Tagihan', 5);
    var jInternet = jadwal('Internet', 'keluar', 300000, 'Tagihan', 10);
    var jCicilan = jadwal('Cicilan paylater', 'keluar', 450000, 'Cicilan', 18, true);
    var urut = 0;
    function t(jenis, nominal, kategori, tanggal, catatan, j, w) {
      var o = { id: uid(), jenis: jenis, nominal: nominal, kategori: kategori, tanggal: tanggal, catatan: catatan || '', sumber: j ? 'auto' : 'manual', jadwalId: j ? j.id : null, splitId: null, zakatId: null, dompetId: (w || wGaji).id, dibuat: Date.now() + (urut++) };
      d.transaksi.push(o);
      if (j) d.konfirmasi[j.id + '|' + tanggal.slice(0, 7)] = { status: 'dikonfirmasi', trxId: o.id };
      return o;
    }
    function pindah(dari, ke, nominal, tanggal, catatan, g) {
      d.pindah.push({ id: uid(), dari: dari.id, ke: ke.id, nominal: nominal, tanggal: tanggal, catatan: catatan || '', tujuanId: g ? g.id : null, dibuat: Date.now() + (urut++) });
    }
    // Pengeluaran rutin Rafa Rp4.500.000 per bulan (Rp4.300.000 tanpa zakat), dibayar dari tiga dompet buku kas.
    var pola = [
      ['03', 35000, 'Makanan', 'Makan siang', 't'], ['04', 150000, 'Transportasi', 'Bensin', 't'], ['06', 420000, 'Makanan', 'Belanja dapur', 'g'],
      ['08', 280000, 'Belanja', 'Pakaian', 'g'], ['09', 48000, 'Makanan', 'Makan siang', 't'], ['11', 150000, 'Transportasi', 'Bensin', 't'],
      ['12', 360000, 'Makanan', 'Belanja dapur', 'g'], ['14', 120000, 'Lainnya', 'Langganan musik', 'd'], ['15', 52000, 'Makanan', 'Makan malam', 't'],
      ['19', 380000, 'Makanan', 'Belanja dapur', 'g'], ['20', 150000, 'Transportasi', 'Bensin', 't'], ['21', 300000, 'Belanja', 'Perlengkapan rumah', 'g'],
      ['22', 115000, 'Makanan', 'Makan bersama', 't'], ['24', 80000, 'Lainnya', 'Pulsa', 'd'], ['26', 410000, 'Makanan', 'Belanja dapur', 'd'],
      ['27', 150000, 'Transportasi', 'Bensin', 't']
    ];
    [b2, b1].forEach(function (b) {
      t('masuk', 8000000, 'Gaji', b + '-01', 'Gaji bulanan', jGaji);
      var zTrx = t('keluar', 200000, 'Zakat & infak', b + '-02', 'Zakat penghasilan ' + H.namaBulanSaja(b));
      var zId = uid();
      zTrx.zakatId = zId;
      d.zakat.riwayat.push({ id: zId, jenis: 'penghasilan', periode: b, label: 'Zakat penghasilan ' + H.namaBulan(b), nominal: 200000, tanggal: b + '-02', kanal: 'BAZNAS', catatan: '', trxId: zTrx.id });
      // Robo budgeting: 15% ke dompet Dana darurat dan 10% ke dompet Investasi (pensiun), sehari setelah gajian.
      pindah(wGaji, wDarurat, 1200000, b + '-02', 'Setoran dana darurat');
      pindah(wGaji, wInvest, 800000, b + '-02', 'Setoran pensiun');
      pindah(wGaji, wTunai, 850000, b + '-03', 'Tarik tunai');
      t('keluar', 350000, 'Tagihan', b + '-05', 'Listrik', jListrik);
      t('keluar', 300000, 'Tagihan', b + '-10', 'Internet', jInternet);
      pindah(wGaji, wDigital, 600000, b + '-13', 'Isi saldo');
      t('keluar', 450000, 'Cicilan', b + '-18', 'Cicilan paylater', jCicilan);
      pindah(wGaji, wMotor, 1000000, b + '-25', 'Setoran Motor', gMotor);
      pindah(wGaji, wLibur, 300000, b + '-25', 'Setoran Liburan ke Rinjani', gLibur);
      pola.forEach(function (p) {
        var o = t('keluar', p[1], p[2], b + '-' + p[0], p[3], null, W[p[4]]);
        if (b === b1 && p[3] === 'Makan bersama') {
          var sb = { id: uid(), judul: 'Makan bersama', tanggal: o.tanggal, subtotal: 400000, pajak: 40000, layanan: 20000, total: 460000, cara: 'rata', bagianSaya: 115000, kategori: 'Makanan', trxId: o.id,
            teman: [{ id: uid(), nama: 'Dika', bagian: 115000, lunas: true, tanggalLunas: o.tanggal }, { id: uid(), nama: 'Sari', bagian: 115000, lunas: false, tanggalLunas: null }, { id: uid(), nama: 'Bima', bagian: 115000, lunas: false, tanggalLunas: null }] };
          o.splitId = sb.id;
          o.sumber = 'split';
          d.splitBill.push(sb);
        }
      });
      var gaji = d.transaksi.filter(function (x) { return x.jenis === 'masuk' && x.tanggal === b + '-01'; })[0];
      d.alokasi.push({ id: uid(), trxId: gaji.id, pendapatan: 8000000, persen: { kebutuhan: 0.7, danaDarurat: 0.15, pensiun: 0.1, zakatInfak: 0.05 }, disetujui: b + '-01' });
    });
    // Bulan berjalan sampai hari ini. Gaji bulan ini sengaja belum dikonfirmasi
    // agar alur konfirmasi Auto Catat bisa langsung dicoba.
    if (hariKe >= 2) pindah(wGaji, wTunai, 300000, bIni + '-02', 'Tarik tunai');
    [['02', 35000, 'Makanan', 'Makan siang', 't'], ['03', 150000, 'Transportasi', 'Bensin', 't'], ['03', 45000, 'Makanan', 'Kopi dan roti', 't'],
      ['06', 420000, 'Makanan', 'Belanja dapur', 'g'], ['08', 280000, 'Belanja', 'Pakaian', 'g'], ['09', 48000, 'Makanan', 'Makan siang', 't'],
      ['12', 360000, 'Makanan', 'Belanja dapur', 'g'], ['15', 52000, 'Makanan', 'Makan malam', 't'], ['20', 150000, 'Transportasi', 'Bensin', 't'],
      ['24', 80000, 'Lainnya', 'Pulsa', 'd'], ['26', 410000, 'Makanan', 'Belanja dapur', 'd']].forEach(function (p) {
      if (Number(p[0]) <= hariKe) t('keluar', p[1], p[2], bIni + '-' + p[0], p[3], null, W[p[4]]);
    });
    if (hariKe >= 5) t('keluar', 350000, 'Tagihan', bIni + '-05', 'Listrik', jListrik);
    if (hariKe >= 10) t('keluar', 300000, 'Tagihan', bIni + '-10', 'Internet', jInternet);
    // Saldo awal dompet buku kas: target saldo hari ini dikurangi arus selama tiga bulan contoh.
    var arus = {};
    d.transaksi.forEach(function (x) { arus[x.dompetId] = (arus[x.dompetId] || 0) + (x.jenis === 'masuk' ? x.nominal : -x.nominal); });
    d.pindah.forEach(function (x) { arus[x.dari] = (arus[x.dari] || 0) - x.nominal; arus[x.ke] = (arus[x.ke] || 0) + x.nominal; });
    [[wTunai, 250000], [wGaji, 1150000], [wDigital, 300000]].forEach(function (x) { x[0].saldoAwal = Math.max(0, x[1] - (arus[x[0].id] || 0)); });
    d.zakat.simpanan = [{ id: uid(), tanggal: b1 + '-28', saldo: 25000000, catatan: 'Total tabungan' }];
    d.pensiun = { setoran: 800000, target: 500000000, imbal: null, dompetId: wInvest.id };
    d.academy.dibaca = ['arus-kas'];
    BP.data = d;
    BP.simpan();
  };

  /* ================= Kategori ================= */

  BP.kategori = function (jenis) { return PAR.kategori[jenis === 'masuk' ? 'masuk' : 'keluar']; };
  BP.ikonKategori = function (nama, jenis) {
    var daftar = BP.kategori(jenis).concat(PAR.kategori.keluar, PAR.kategori.masuk);
    for (var i = 0; i < daftar.length; i++) if (daftar[i].nama === nama) return daftar[i].ikon;
    return 'lainnya';
  };

  /* ================= Auto Catat ================= */

  // Jadwal yang sudah jatuh tanggal tetapi belum dikonfirmasi atau dilewati.
  BP.tertunda = function () {
    var kini = hariIni(), bIni = kini.slice(0, 7), hasil = [];
    BP.data.jadwal.forEach(function (j) {
      if (!j.aktif) return;
      var awal = j.mulai.slice(0, 7);
      var batasAwal = H.tambahBulan(bIni, -11);
      var k = awal > batasAwal ? awal : batasAwal;
      for (var i = 0; i < 13 && k <= bIni; i++) {
        var t = H.tanggalDalamBulan(k, j.hari);
        var kunci = j.id + '|' + k;
        if (t >= j.mulai && t <= kini && !BP.data.konfirmasi[kunci]) hasil.push({ kunci: kunci, jadwal: j, tanggal: t, bulan: k });
        k = H.tambahBulan(k, 1);
      }
    });
    return hasil.sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : 0; });
  };

  // Jatuh tempo selama dijeda dianggap dilewati, jadi melanjutkan jadwal tidak menagih bulan yang memang dihentikan.
  // Yang sudah menunggu konfirmasi sebelum dijeda tetap menunggu. sejak kosong: awal jedanya tidak tercatat (data lama).
  function lewatiSelamaJeda(j, sejak) {
    var kini = hariIni(), bIni = kini.slice(0, 7), konf = BP.data.konfirmasi;
    for (var i = 11; i >= 0; i--) {
      var k = H.tambahBulan(bIni, -i), t = H.tanggalDalamBulan(k, j.hari), kunci = j.id + '|' + k;
      if (t >= j.mulai && t < kini && (!sejak || t >= sejak) && !konf[kunci]) konf[kunci] = { status: 'dilewati', trxId: null };
    }
  }
  BP.aturJadwalAktif = function (j, aktif) {
    if (j.aktif === aktif) return;
    if (aktif) lewatiSelamaJeda(j, j.jedaSejak);
    j.jedaSejak = aktif ? null : hariIni();
    j.aktif = aktif;
  };
  BP.aturAutoCatat = function (nyala) {
    var pg = BP.data.pengaturan;
    if (pg.autoCatat === nyala) return;
    if (nyala) BP.data.jadwal.forEach(function (j) { if (j.aktif) lewatiSelamaJeda(j, pg.autoCatatJeda); });
    pg.autoCatatJeda = nyala ? null : hariIni();
    pg.autoCatat = nyala;
  };

  // Status jadwal untuk bulan ini dan tanggal berikutnya.
  BP.statusJadwal = function (j) {
    var kini = hariIni(), bIni = kini.slice(0, 7);
    var tIni = H.tanggalDalamBulan(bIni, j.hari);
    var konf = BP.data.konfirmasi[j.id + '|' + bIni];
    var berikut = tIni;
    if (konf || tIni < kini) berikut = H.tanggalDalamBulan(H.tambahBulan(bIni, 1), j.hari);
    if (berikut < j.mulai) {
      var bMulai = j.mulai.slice(0, 7);
      berikut = H.tanggalDalamBulan(bMulai, j.hari);
      if (berikut < j.mulai) berikut = H.tanggalDalamBulan(H.tambahBulan(bMulai, 1), j.hari);
    }
    var teks, jenis = 'netral';
    if (!j.aktif) { teks = 'Dijeda'; }
    else if (konf && konf.status === 'dikonfirmasi') {
      var trx = BP.data.transaksi.filter(function (x) { return x.id === konf.trxId; })[0];
      teks = 'Tercatat ' + H.formatTanggal(trx ? trx.tanggal : tIni, 'pendek'); jenis = 'primer';
    } else if (konf && konf.status === 'dilewati') { teks = 'Dilewati bulan ini'; }
    else if (tIni <= kini && tIni >= j.mulai) { teks = 'Menunggu'; jenis = 'emas'; }
    else { teks = 'Berikutnya ' + H.formatTanggal(berikut, 'pendek'); }
    return { teks: teks, jenis: jenis, berikut: berikut, pengingat: j.ingatkan ? H.tambahHari(berikut, -PAR.cicilan.pengingatHariSebelum) : null };
  };

  /* ================= Zakat: status bayar ================= */

  // Selisih di bawah Rp1.000 dianggap pembulatan, jadi tetap lunas.
  var PEMBULATAN_ZAKAT = 1000;
  function bayarZakat(saring) { return BP.data.zakat.riwayat.filter(saring); }
  function jumlahBayar(daftar) { return daftar.reduce(function (a, r) { return a + r.nominal; }, 0); }
  // tagihan: zakat menurut catatan sekarang. daftar: semua pembayaran untuk tagihan itu.
  function statusBayar(tagihan, daftar, sudahLain) {
    var bayar = jumlahBayar(daftar), kurang = Math.max(0, tagihan - bayar - (sudahLain || 0));
    if (kurang < PEMBULATAN_ZAKAT && (bayar > 0 || sudahLain > 0)) kurang = 0;
    return { tagihan: tagihan, bayar: bayar, daftar: daftar, kurang: kurang, lunas: tagihan > 0 && kurang === 0, sebagian: bayar > 0 && kurang > 0 };
  }
  BP.penghasilanBulan = function (kunci) {
    return BP.data.transaksi.reduce(function (a, t) { return a + (t.jenis === 'masuk' && t.tanggal.slice(0, 7) === kunci ? t.nominal : 0); }, 0);
  };
  // Zakat penghasilan satu bulan. Zakat yang dibayar sekaligus setahun melunasi bulan-bulan di tahun itu, mulai dari Januari.
  BP.zakatBulan = function (bulan) {
    var tahun = bulan.slice(0, 4), hasil = null;
    var sisaTahunan = jumlahBayar(bayarZakat(function (r) { return r.jenis === 'penghasilan-tahunan' && r.periode === tahun; }));
    for (var k = sisaTahunan > 0 ? tahun + '-01' : bulan; k <= bulan; k = H.tambahBulan(k, 1)) {
      var z = H.zakatPenghasilanBulan(BP.penghasilanBulan(k), k);
      var daftar = bayarZakat(function (r) { return r.jenis === 'penghasilan' && r.periode === k; });
      var pakai = Math.min(sisaTahunan, statusBayar(z.zakat, daftar).kurang);
      sisaTahunan -= pakai;
      hasil = Object.assign(z, statusBayar(z.zakat, daftar, pakai), { dariTahunan: pakai });
    }
    return hasil;
  };
  BP.zakatTahun = function (tahun) {
    tahun = String(tahun);
    var total = BP.data.transaksi.reduce(function (a, t) { return a + (t.jenis === 'masuk' && t.tanggal.slice(0, 4) === tahun ? t.nominal : 0); }, 0);
    var daftar = bayarZakat(function (r) { return (r.jenis === 'penghasilan' || r.jenis === 'penghasilan-tahunan') && r.periode.slice(0, 4) === tahun; });
    var z = H.zakatPenghasilanTahun(total, jumlahBayar(daftar), Number(tahun));
    return Object.assign(z, statusBayar(z.zakatSetahun, daftar));
  };
  // Pembayaran zakat simpanan dicocokkan dengan haul yang masanya beririsan lebih dari separuh. Mencocokkan tanggal
  // akhirnya saja tidak cukup: catatan saldo lama yang ditambahkan belakangan bisa menggeser haul yang sudah dibayar.
  BP.zakatHaul = function (x) {
    var lama = H.selisihHari(x.mulai, x.akhir);
    return statusBayar(x.zakat, bayarZakat(function (r) {
      if (r.jenis !== 'simpanan' || !H.validISO(r.periode)) return false;
      var a = r.haulMulai || H.tambahHari(r.periode, -354);
      return H.selisihHari(a > x.mulai ? a : x.mulai, r.periode < x.akhir ? r.periode : x.akhir) * 2 > lama;
    }));
  };
  BP.zakatFitrahDibayar = function (tahunHijriah) {
    return bayarZakat(function (r) { return r.jenis === 'fitrah' && r.periode === 'fitrah-' + tahunHijriah; });
  };
  BP.alokasiUntuk = function (trxId) {
    return BP.data.alokasi.filter(function (a) { return a.trxId === trxId; })[0] || null;
  };

  /* ================= Dompet, pindah, dan tujuan =================
     Aturan hitung mengikuti Kartu Logika di halaman Figma "F · Dompet & Tujuan". */

  function punya(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function urutDompet(a, b) { return a.urut - b.urut || (a.dibuat < b.dibuat ? -1 : a.dibuat > b.dibuat ? 1 : 0); }

  BP.cariDompet = function (id) {
    if (!id) return null;
    var L = BP.data.dompet;
    for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i];
    return null;
  };
  // Dompet yang belum dihapus, termasuk yang diarsipkan (saldonya tetap ikut total).
  BP.dompetAda = function () { return BP.data.dompet.filter(function (w) { return !w.dihapus; }).sort(urutDompet); };
  // Dompet aktif: tampil di Beranda dan di pilihan Catat.
  BP.dompetAktif = function () { return BP.dompetAda().filter(function (w) { return !w.arsip; }); };
  BP.dompetBisaDipakai = function (id) { var w = BP.cariDompet(id); return !!(w && !w.dihapus && !w.arsip); };
  BP.idDompetBawaan = function () {
    var akt = BP.dompetAktif();
    var w = akt.filter(function (x) { return x.bukuKas; })[0] || akt[0] || BP.dompetAda()[0] || BP.data.dompet[0];
    return w ? w.id : null;
  };
  // Dompet yang langsung terpilih di Catat: dompet terakhir yang dipakai, bila masih aktif.
  BP.dompetPilihan = function () {
    var id = BP.data.pengaturan.dompetTerakhir;
    return BP.dompetBisaDipakai(id) ? id : BP.idDompetBawaan();
  };
  BP.namaDompet = function (id) { var w = BP.cariDompet(id); return !w ? 'Dompet' : w.dihapus ? 'Dompet dihapus' : w.nama; };

  // Saldo dompet = saldo saat dibuat + pemasukan − pengeluaran ± pindah ± penyesuaian.
  BP.saldoDompet = function () {
    var d = BP.data, s = {};
    d.dompet.forEach(function (w) { s[w.id] = w.saldoAwal; });
    d.transaksi.forEach(function (t) { if (punya(s, t.dompetId)) s[t.dompetId] += t.jenis === 'masuk' ? t.nominal : -t.nominal; });
    d.pindah.forEach(function (p) {
      if (punya(s, p.dari)) s[p.dari] -= p.nominal;
      if (punya(s, p.ke)) s[p.ke] += p.nominal;
    });
    d.penyesuaian.forEach(function (x) { if (punya(s, x.dompetId)) s[x.dompetId] += x.selisih; });
    return s;
  };
  // Saldo buku kas = dompet yang sakelarnya nyala. Total = semua dompet yang belum dihapus (termasuk arsip).
  BP.ringkasDompet = function () {
    var s = BP.saldoDompet(), bk = 0, luar = 0, nBk = 0, nLuar = 0;
    BP.dompetAda().forEach(function (w) {
      if (w.bukuKas) { bk += s[w.id]; if (!w.arsip) nBk++; } else { luar += s[w.id]; if (!w.arsip) nLuar++; }
    });
    return { saldo: s, bukuKas: bk, luar: luar, total: bk + luar, jumlahBukuKas: nBk, jumlahLuar: nLuar };
  };
  BP.petaBukuKas = function () { var p = {}; BP.data.dompet.forEach(function (w) { p[w.id] = w.bukuKas; }); return p; };
  // Transaksi di dompet buku kas: dasar Beranda, Ringkasan, cek arus kas, dana darurat, dan robo budgeting.
  // Dompet yang sudah dihapus tetap memakai sakelarnya, jadi laporan bulan lalu tidak berubah.
  BP.trxBukuKas = function () {
    var p = BP.petaBukuKas();
    return BP.data.transaksi.filter(function (t) { return p[t.dompetId] !== false; });
  };
  BP.diBukuKas = function (t) { var w = BP.cariDompet(t && t.dompetId); return !w || w.bukuKas; };
  // Pindah: 'sisih' (buku kas → luar), 'ambil' (luar → buku kas), 'antar' (sesama buku kas atau sesama luar).
  BP.jenisPindah = function (p, peta) {
    peta = peta || BP.petaBukuKas();
    var a = peta[p.dari] !== false, b = peta[p.ke] !== false;
    return a && !b ? 'sisih' : !a && b ? 'ambil' : 'antar';
  };
  BP.LABEL_PINDAH = { sisih: 'Disisihkan', ambil: 'Diambil dari tabungan', antar: 'Antardompet' };
  BP.cariPindah = function (id) {
    if (!id) return null;
    return BP.data.pindah.filter(function (p) { return p.id === id; })[0] || null;
  };

  // Untuk apa dompet ini dipakai: dana darurat, pensiun, atau tujuan pribadi yang masih berjalan.
  BP.pemakaianDompet = function (id) {
    var d = BP.data;
    if (!id) return null;
    if (d.danaDarurat.dompetId === id) return { jenis: 'dana-darurat', label: 'Untuk dana darurat', href: '#/budget?tab=dana-darurat' };
    if (d.pensiun.dompetId === id) return { jenis: 'pensiun', label: 'Untuk pensiun', href: '#/pensiun' };
    var g = d.tujuan.filter(function (x) { return x.status === 'berjalan' && x.dompetId === id; })[0];
    if (g) return { jenis: 'tujuan', tujuan: g, label: 'Tujuan: ' + g.nama, href: '#/tujuan/detail?id=' + encodeURIComponent(g.id) };
    return null;
  };

  BP.jumlahCatatanBulan = function (id, bulan) {
    var n = 0;
    BP.data.transaksi.forEach(function (t) { if (t.dompetId === id && t.tanggal.slice(0, 7) === bulan) n++; });
    BP.data.pindah.forEach(function (p) { if ((p.dari === id || p.ke === id) && p.tanggal.slice(0, 7) === bulan) n++; });
    return n;
  };

  // Semua catatan (transaksi, pindah, penyesuaian) dalam satu daftar, terbaru di atas.
  // o: { dompetId (satu dompet), bukuKas (true: hanya yang menyentuh dompet buku kas), bulan,
  //      jenis: '' | 'masuk' | 'keluar' | 'pindah' }
  BP.aktivitas = function (o) {
    o = o || {};
    var d = BP.data, hasil = [], peta = BP.petaBukuKas();
    function cocok(tg) { return !o.bulan || tg.slice(0, 7) === o.bulan; }
    function dalam(id) { return o.dompetId ? id === o.dompetId : !o.bukuKas || peta[id] !== false; }
    if (o.jenis !== 'pindah') d.transaksi.forEach(function (t) {
      if (!dalam(t.dompetId) || (o.jenis && t.jenis !== o.jenis) || !cocok(t.tanggal)) return;
      hasil.push({ jenis: 'trx', tanggal: t.tanggal, dibuat: t.dibuat, data: t });
    });
    if (!o.jenis || o.jenis === 'pindah') {
      d.pindah.forEach(function (p) {
        if ((!dalam(p.dari) && !dalam(p.ke)) || !cocok(p.tanggal)) return;
        hasil.push({ jenis: 'pindah', tanggal: p.tanggal, dibuat: p.dibuat, data: p });
      });
    }
    if (!o.jenis) d.penyesuaian.forEach(function (x) {
      if (dalam(x.dompetId) && cocok(x.tanggal)) hasil.push({ jenis: 'sesuai', tanggal: x.tanggal, dibuat: x.dibuat, data: x });
    });
    return hasil.sort(function (a, b) {
      if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? 1 : -1;
      return (b.dibuat || 0) - (a.dibuat || 0);
    });
  };
  // Pengaruh satu catatan terhadap saldo dompet tertentu, atau terhadap buku kas bila dompetId kosong.
  BP.efekAktivitas = function (x, dompetId, peta) {
    var v = x.data;
    if (x.jenis === 'trx') {
      if (dompetId ? v.dompetId !== dompetId : (peta || BP.petaBukuKas())[v.dompetId] === false) return 0;
      return v.jenis === 'masuk' ? v.nominal : -v.nominal;
    }
    if (x.jenis === 'sesuai') return dompetId ? (v.dompetId === dompetId ? v.selisih : 0) : (peta || BP.petaBukuKas())[v.dompetId] === false ? 0 : v.selisih;
    if (dompetId) return v.ke === dompetId ? v.nominal : v.dari === dompetId ? -v.nominal : 0;
    var j = BP.jenisPindah(v, peta);
    return j === 'sisih' ? -v.nominal : j === 'ambil' ? v.nominal : 0;
  };

  // Catatan setoran dana darurat yang uangnya sudah masuk saldo dompet ini tidak dihitung lagi sendiri.
  BP.serapSetoranDD = function (idDompet) {
    BP.data.danaDarurat.setoran.forEach(function (s) { if (!s.dompetId) s.dompetId = idDompet; });
  };

  /* ----- Tujuan dan kalkulator dua arah ----- */

  BP.cariTujuan = function (id) {
    if (!id) return null;
    return BP.data.tujuan.filter(function (g) { return g.id === id; })[0] || null;
  };
  BP.tujuanAktif = function () { return BP.data.tujuan.filter(function (g) { return g.status === 'berjalan'; }); };
  function selisihBulan(a, b) {
    var x = a.split('-').map(Number), y = b.split('-').map(Number);
    return (y[0] - x[0]) * 12 + (y[1] - x[1]);
  }
  BP.selisihBulan = selisihBulan;
  // Setoran = pindah ke dompet tujuan (Kartu Logika F), baik lewat tombol Setor maupun Pindah biasa.
  BP.sudahSetorBulan = function (g, bulan) {
    return BP.data.pindah.some(function (p) {
      return ((g.id && p.tujuanId === g.id) || (g.dompetId && p.ke === g.dompetId)) && p.tanggal.slice(0, 7) === bulan;
    });
  };
  // Tujuan pribadi yang masih berjalan dan memakai dompet ini (untuk menandai pindah sebagai setoran).
  BP.tujuanDompet = function (id) {
    if (!id) return null;
    return BP.tujuanAktif().filter(function (g) { return g.dompetId === id; })[0] || null;
  };
  // Terkumpul = saldo dompet yang ditautkan.
  BP.terkumpulTujuan = function (g, saldo) {
    var w = BP.cariDompet(g.dompetId);
    if (!w || w.dihapus) return 0;
    saldo = saldo || BP.saldoDompet();
    return Math.max(0, saldo[w.id] || 0);
  };

  // Target setelah naik "kenaikan" persen per tahun selama sekian bulan.
  function targetNaik(target, kenaikan, bulan) {
    return kenaikan > 0 && bulan > 0 ? Math.round(target * Math.pow(1 + kenaikan / 100, bulan / 12)) : target;
  }
  function bulanSejakTarget(g) { return Math.max(0, selisihBulan((g.targetSejak || g.dibuat || hariIni()).slice(0, 7), BP.bulanIni())); }
  // Target menurut harga bulan ini. Tanpa kenaikan harga, sama dengan target yang diisi.
  BP.targetKini = function (g) { return targetNaik(g.target, g.kenaikan, bulanSejakTarget(g)); };

  // o: { target, terkumpul, mode: 'setoran' | 'tanggal', setoran, bulanTarget, hariSetor, kenaikan (% per tahun), sudahSetor,
  //      menunggu (setoran bulan ini sudah jatuh tanggal tetapi masih bisa dicatat), bulanLewat (bulan sejak target diisi) }
  // Dari setoran: n = jumlah setor sampai terkumpul ≥ target (dibulatkan ke atas).
  // Dari tanggal: setoran = sisa ÷ jumlah bulan, dibulatkan ke atas ke Rp1.000.
  // Kenaikan harga g: target saat tercapai = target × (1 + g)^((bulanLewat + n) ÷ 12), n dicari ulang.
  BP.hitungRencana = function (o) {
    var kini = hariIni(), bIni = kini.slice(0, 7);
    var hari = o.hariSetor || 25;
    // Setoran pertama bulan ini bila bulan ini belum menyetor dan tanggal setornya belum lewat atau setorannya
    // masih menunggu dicatat; selain itu bulan depan.
    var bulanIniIkut = !o.sudahSetor && (o.menunggu || kini <= H.tanggalDalamBulan(bIni, hari));
    var mulai = bulanIniIkut ? bIni : H.tambahBulan(bIni, 1);
    function targetPada(n) { return targetNaik(o.target, o.kenaikan, (o.bulanLewat || 0) + n); }
    var target = targetPada(0);
    var r = {
      mulai: mulai, tanggalMulai: H.tanggalDalamBulan(mulai, hari), hariSetor: hari, target: target, targetAwal: o.target, terkumpul: o.terkumpul,
      kenaikan: o.kenaikan || 0, sisa: Math.max(0, target - o.terkumpul), progres: target > 0 ? Math.min(1, o.terkumpul / target) : 0
    };
    if (o.terkumpul >= target) { r.tercapai = true; r.n = 0; r.setoranBulan = 0; r.bulanSelesai = bIni; r.targetAkhir = target; return r; }
    if (o.mode === 'tanggal' && o.bulanTarget) {
      var m = selisihBulan(mulai, o.bulanTarget) + 1;
      r.lewat = m < 1;
      m = Math.max(1, m);
      r.n = m;
      r.targetAkhir = targetPada(m);
      r.setoranBulan = Math.ceil(Math.max(0, r.targetAkhir - o.terkumpul) / m / 1000) * 1000;
      r.bulanSelesai = r.lewat ? mulai : o.bulanTarget;
      return r;
    }
    r.setoranBulan = o.setoran || 0;
    if (!(r.setoranBulan > 0)) { r.tanpaSetoran = true; return r; }
    var n = 1;
    while (n <= 600 && o.terkumpul + n * r.setoranBulan < targetPada(n)) n++;
    if (n > 600) { r.terlaluLama = true; return r; }
    r.n = n;
    r.targetAkhir = targetPada(n);
    r.bulanSelesai = H.tambahBulan(mulai, n - 1);
    return r;
  };
  BP.rencanaTujuan = function (g, saldo) {
    var bIni = BP.bulanIni();
    return BP.hitungRencana({
      target: g.target, terkumpul: BP.terkumpulTujuan(g, saldo), mode: g.mode, setoran: g.setoran, bulanTarget: g.bulanTarget,
      hariSetor: g.hariSetor, kenaikan: g.kenaikan, bulanLewat: bulanSejakTarget(g),
      sudahSetor: BP.sudahSetorBulan(g, bIni) || g.dilewati.indexOf(bIni) >= 0, menunggu: setoranMenunggu(g)
    });
  };
  // Setor otomatis berhenti selama dompet asal atau dompet tujuannya diarsipkan atau dihapus. Hasilnya dompet itu.
  BP.dompetPenghenti = function (g) {
    if (!g.otomatis) return null;
    if (!BP.dompetBisaDipakai(g.dariDompetId)) return BP.cariDompet(g.dariDompetId);
    return g.dompetId && !BP.dompetBisaDipakai(g.dompetId) ? BP.cariDompet(g.dompetId) : null;
  };
  // Setoran otomatis bulan ini sudah jatuh tanggal, tetapi belum dicatat atau dilewati.
  // Tujuan yang dibuat sesudah tanggal setornya lewat baru mulai bulan depan.
  // dompetBaru: dompet tujuannya baru dibuat saat rencana disimpan (pratinjau di formulir).
  function setoranMenunggu(g, dompetBaru) {
    var kini = hariIni(), b = kini.slice(0, 7), jatuh = H.tanggalDalamBulan(b, g.hariSetor);
    return g.otomatis && kini >= jatuh && jatuh >= g.dibuat && BP.dompetBisaDipakai(g.dariDompetId) && (!!dompetBaru || BP.dompetBisaDipakai(g.dompetId)) &&
      g.dilewati.indexOf(b) < 0 && !BP.sudahSetorBulan(g, b);
  }
  BP.setoranMenunggu = setoranMenunggu;

  // Ruang menabung tujuan pribadi = jatah kebutuhan 70% − rata-rata pengeluaran 3 bulan (tanpa zakat dan infak)
  // − setoran tujuan pribadi lain. Hanya dompet buku kas yang dihitung.
  BP.ruangMenabung = function (kecualiId, saldo) {
    var trx = BP.trxBukuKas(), zi = PAR.kategori.zakatInfak;
    var rata = H.rataPengeluaranBulanan(trx.filter(function (t) { return t.kategori !== zi; }), hariIni());
    var bulan = rata.bulan.length ? rata.bulan : [BP.bulanIni()];
    var masuk = 0;
    trx.forEach(function (t) { if (t.jenis === 'masuk' && bulan.indexOf(t.tanggal.slice(0, 7)) >= 0) masuk += t.nominal; });
    var rataMasuk = Math.round(masuk / bulan.length);
    var pos = PAR.alokasi.pos.filter(function (p) { return p.kunci === 'kebutuhan'; })[0];
    var persen = pos ? pos.persen : 0.7;
    var jatah = Math.round(rataMasuk * persen);
    saldo = saldo || BP.saldoDompet();
    var lain = 0, rincian = [];
    BP.tujuanAktif().forEach(function (g) {
      if (g.id === kecualiId) return;
      var r = BP.rencanaTujuan(g, saldo), s = r.tercapai || r.lewat ? 0 : (r.setoranBulan || 0);
      if (s <= 0) return;
      lain += s;
      rincian.push({ tujuan: g, setoran: s });
    });
    var total = jatah - rata.nilai;
    return { bisa: rataMasuk > 0, persen: persen, rataMasuk: rataMasuk, jatah: jatah, pengeluaran: rata.nilai, perkiraan: rata.perkiraan, bulan: bulan, total: total, lain: lain, ruang: total - lain, rincian: rincian };
  };

  // Setoran tujuan (setor otomatis lewat Auto Catat) yang sudah jatuh tanggal bulan ini dan belum dicatat atau dilewati.
  BP.setoranTertunda = function () {
    var b = BP.bulanIni(), saldo = BP.saldoDompet(), hasil = [];
    BP.tujuanAktif().forEach(function (g) {
      if (!setoranMenunggu(g)) return;
      var r = BP.rencanaTujuan(g, saldo);
      if (r.tercapai || r.lewat || !(r.setoranBulan > 0)) return;
      hasil.push({ tujuan: g, tanggal: H.tanggalDalamBulan(b, g.hariSetor), nominal: r.setoranBulan, bulan: b });
    });
    return hasil;
  };

  /* ================= Pengingat di Beranda ================= */

  // "Kebutuhan 70%, dana darurat 15%, pensiun 10%, zakat & infak 5%" menurut parameter.js.
  BP.teksAlokasi = function () {
    return PAR.alokasi.pos.map(function (p, i) { return (i ? p.label.charAt(0).toLowerCase() + p.label.slice(1) : p.label) + ' ' + H.formatPersen(p.persen); }).join(', ');
  };
  BP.teksTarifZakat = function () { return H.formatPersen(PAR.zakat.tarif, 1); };

  BP.pengingat = function () {
    var d = BP.data, kini = hariIni(), daftar = [];
    var rp = H.formatRupiah;
    // Auto Catat menunggu konfirmasi
    if (d.pengaturan.autoCatat) {
      BP.tertunda().forEach(function (k) {
        var cicilanHariIni = k.jadwal.ingatkan && k.jadwal.jenis === 'keluar' && k.tanggal === kini;
        daftar.push({
          urut: cicilanHariIni ? 0 : 2, warna: cicilanHariIni ? 'merah' : '', ikon: cicilanHariIni ? 'peringatan' : 'ulang',
          label: cicilanHariIni ? 'Jatuh tempo hari ini' : 'Menunggu konfirmasi',
          judul: k.jadwal.nama + ' ' + rp(k.jadwal.nominal),
          ket: (k.tanggal === kini ? 'Jatuh tanggal hari ini.' : 'Jatuh tanggal ' + H.formatTanggal(k.tanggal, 'sedang') + '.') + ' Periksa nominalnya, lalu konfirmasi.',
          href: '#/auto-catat/konfirmasi?k=' + encodeURIComponent(k.kunci)
        });
      });
      // Cicilan H−3 sampai H−1
      d.jadwal.forEach(function (j) {
        if (!j.aktif || !j.ingatkan) return;
        var s = BP.statusJadwal(j);
        var sisa = H.selisihHari(kini, s.berikut);
        if (sisa >= 1 && sisa <= PAR.cicilan.pengingatHariSebelum) {
          var masuk = j.jenis === 'masuk', tglJ = H.formatTanggal(s.berikut, 'pendek');
          daftar.push({
            urut: masuk ? 5 : 0, warna: masuk ? '' : 'merah', ikon: masuk ? 'ulang' : 'peringatan', label: (masuk ? 'Masuk ' : 'Jatuh tempo ') + sisa + ' hari lagi',
            judul: j.nama + ' ' + rp(j.nominal),
            ket: masuk ? 'Dijadwalkan ' + tglJ + '. Konfirmasi setelah uangnya diterima.'
              : j.kategori === PAR.kategori.cicilan ? 'Bayar sebelum ' + tglJ + ' di aplikasi pemberi pinjaman agar tidak kena denda keterlambatan.'
              : 'Siapkan dananya sebelum ' + tglJ + ', lalu konfirmasi setelah dibayar.',
            href: '#/auto-catat'
          });
        }
      });
      // Setoran tujuan yang dijadwalkan: dicatat sebagai pindah ke dompet tujuan setelah uangnya dipindahkan.
      BP.setoranTertunda().forEach(function (k) {
        daftar.push({
          urut: 2, warna: '', ikon: 'bendera', label: 'Setoran tujuan',
          judul: k.tujuan.nama + ' ' + rp(k.nominal),
          ket: 'Pindah dari ' + BP.namaDompet(k.tujuan.dariDompetId) + ' ke ' + BP.namaDompet(k.tujuan.dompetId) + ', jatuh tanggal ' + H.formatTanggal(k.tanggal, 'pendek') + '. Catat setelah uangnya dipindahkan.',
          href: '#/pindah?tujuan=' + encodeURIComponent(k.tujuan.id)
        });
      });
    }
    // Tujuan yang bulan targetnya sudah lewat, dan yang saldonya sudah mencapai target (tawarkan tandai tercapai).
    var saldoW = BP.saldoDompet();
    BP.tujuanAktif().forEach(function (g) {
      var r = BP.rencanaTujuan(g, saldoW), target = r.target;
      if (r.lewat) {
        daftar.push({
          urut: 3, warna: 'emas', ikon: 'bendera', label: 'Bulan target sudah lewat',
          judul: g.nama + ' kurang ' + rp(r.sisa),
          ket: 'Rencananya selesai ' + H.namaBulan(g.bulanTarget) + '. Pilih bulan baru atau ubah setorannya.',
          href: '#/tujuan/ubah?id=' + encodeURIComponent(g.id)
        });
      }
      if (!g.dompetId || !r.tercapai) return;
      daftar.push({
        urut: 1, warna: '', ikon: 'bendera', label: 'Tujuan tercapai',
        judul: g.nama + ' sudah terkumpul',
        ket: 'Saldo ' + BP.namaDompet(g.dompetId) + ' sudah mencapai target ' + rp(target) + '. Tandai tercapai supaya setorannya berhenti.',
        href: '#/tujuan/detail?id=' + encodeURIComponent(g.id)
      });
    });
    // Pendapatan di dompet buku kas yang belum dibagi (31 hari terakhir)
    d.transaksi.forEach(function (t) {
      if (t.jenis !== 'masuk' || BP.alokasiUntuk(t.id) || !BP.diBukuKas(t)) return;
      var umur = H.selisihHari(t.tanggal, kini);
      if (umur < 0 || umur > 31) return;
      daftar.push({
        urut: 3, warna: '', ikon: 'budget', label: 'Usulan alokasi',
        judul: 'Bagi ' + rp(t.nominal) + ' ke ' + PAR.alokasi.pos.length + ' pos',
        ket: (t.catatan || t.kategori) + ', ' + H.formatTanggal(t.tanggal, 'pendek') + '. ' + BP.teksAlokasi() + '.',
        href: '#/alokasi/usulan?trx=' + encodeURIComponent(t.id)
      });
    });
    // Zakat penghasilan bulan ini dan bulan lalu. Bulan berjalan yang sudah dibayar baru diingatkan lagi bulan depan
    // bila masih kurang (misalnya ada penghasilan susulan), karena totalnya belum pasti sebelum bulannya selesai.
    var bIni = kini.slice(0, 7);
    [H.tambahBulan(bIni, -1), bIni].forEach(function (b) {
      var z = BP.zakatBulan(b), sudah = z.bayar + z.dariTahunan;
      if (!z.wajib || z.kurang === 0 || (b === bIni && sudah > 0)) return;
      daftar.push({
        urut: 4, warna: 'emas', ikon: 'zakat', label: 'Zakat penghasilan · ' + H.namaBulanSaja(b),
        judul: sudah > 0 ? 'Masih kurang ' + rp(z.kurang) : rp(z.kurang) + ' siap ditunaikan',
        ket: sudah > 0 ? 'Zakat ' + H.namaBulanSaja(b) + ' ' + rp(z.zakat) + ' dari penghasilan ' + rp(z.penghasilan) + ', baru dibayar ' + rp(sudah) + '.'
          : 'Penghasilan ' + rp(z.penghasilan) + ' mencapai nisab ' + rp(z.nisab) + '. Tarif ' + BP.teksTarifZakat() + '.',
        href: '#/zakat?tab=penghasilan&bulan=' + b
      });
    });
    // Zakat simpanan (haul)
    var hs = H.statusHaul(d.zakat.simpanan, kini);
    hs.selesai.forEach(function (x) {
      var s = BP.zakatHaul(x);
      if (s.kurang === 0 || H.selisihHari(x.akhir, kini) > 400) return;
      daftar.push({
        urut: 4, warna: 'emas', ikon: 'zakat', label: 'Zakat simpanan jatuh tempo',
        judul: s.sebagian ? 'Masih kurang ' + rp(s.kurang) : rp(x.zakat),
        ket: 'Haul berakhir ' + H.formatTanggal(x.akhir, 'sedang') + '. ' + BP.teksTarifZakat() + ' × saldo ' + rp(x.saldoAkhir) + (s.sebagian ? ' = ' + rp(x.zakat) + ', baru dibayar ' + rp(s.bayar) : '') + '.',
        href: '#/zakat?tab=simpanan'
      });
    });
    if (hs.berjalan && hs.berjalan.sisaHari <= 30) {
      daftar.push({
        urut: 5, warna: 'emas', ikon: 'jam', label: 'Haul simpanan',
        judul: 'Berakhir ' + H.formatTanggal(hs.berjalan.akhir, 'sedang'),
        ket: hs.berjalan.sisaHari + ' hari lagi (' + H.formatHijriah(hs.berjalan.akhir) + '). Perkiraan zakat ' + rp(hs.perkiraanZakat) + '.',
        href: '#/zakat?tab=simpanan'
      });
    }
    // Zakat fitrah menjelang Idulfitri
    var jf = H.jadwalFitrah(kini);
    if (jf.dalamMasaPengingat && !BP.zakatFitrahDibayar(jf.tahunHijriah).length) {
      var zf = H.zakatFitrah(d.profil.anggotaKeluarga, d.zakat.fitrahPerJiwa);
      daftar.push({
        urut: kini >= jf.pengingat ? 1 : 5, warna: 'emas', ikon: 'zakat', label: 'Zakat fitrah ' + jf.tahunHijriah + ' H',
        judul: rp(zf.total) + ' untuk ' + zf.jiwa + ' jiwa',
        ket: 'Idulfitri ' + H.formatTanggal(jf.idulfitri, 'sedang') + (jf.sisaHari > 0 ? ' (' + jf.sisaHari + ' hari lagi).' : jf.sisaHari === 0 ? ' (hari ini).' : '. Tunaikan sebelum salat Id bila di tempatmu Idulfitri hari ini.'),
        href: '#/zakat?tab=fitrah'
      });
    }
    // Cadangan berkala
    if (d.pengaturan.pengingatCadangan && d.transaksi.length > 0) {
      var tc = d.pengaturan.terakhirCadang;
      var lama = tc ? H.selisihHari(tc, kini) : null;
      if (!tc || lama >= PAR.cadangan.pengingatHari) {
        daftar.push({
          urut: 6, warna: '', ikon: 'unduh', label: 'Cadangan data',
          judul: tc ? 'Terakhir dicadangkan ' + H.formatTanggal(tc, 'pendek') : 'Belum pernah dicadangkan',
          ket: 'Cadangkan supaya catatan tidak hilang bila data browser terhapus atau ganti HP.',
          href: '#/pengaturan'
        });
      }
    }
    // Pengingat harian mencatat (setelah pukul 20.00)
    if (d.pengaturan.pengingatHarian && new Date().getHours() >= PAR.pengingatHarian.jam) {
      var adaHariIni = d.transaksi.some(function (t) { return t.tanggal === kini; }) || d.pindah.some(function (p) { return p.tanggal === kini; });
      if (!adaHariIni) {
        daftar.push({ urut: 7, warna: '', ikon: 'catat', label: 'Pengingat harian', judul: 'Belum ada catatan hari ini', ket: 'Catat pengeluaran hari ini selagi ingat.', href: '#/catat' });
      }
    }
    return daftar.sort(function (a, b) { return a.urut - b.urut; });
  };

  /* ================= Potongan tampilan ================= */

  var ui = BP.ui;

  ui.kotakInfo = function (isi, jenis, namaIkon) {
    return '<div class="kotak-info ' + (jenis || '') + '">' + ikon(namaIkon || (jenis === 'peringatan' ? 'peringatan' : 'info'), 20) + '<div>' + isi + '</div></div>';
  };
  ui.disclaimer = function (tambahan) {
    return '<p class="catatan-kaki">' + (tambahan ? tambahan + ' ' : '') + esc(PAR.disclaimer) + '</p>';
  };
  // Penjelasan panjang (dasar hitungan, sumber angka) dilipat supaya layar tidak penuh teks.
  ui.rinci = function (judul, isiHtml, namaIkon) {
    return '<details class="rinci"><summary>' + ikon(namaIkon || 'info', 20) + '<span>' + esc(judul) + '</span>' + ikon('bawah', 18) + '</summary><p>' + isiHtml + '</p></details>';
  };
  ui.kosong = function (namaIkon, judul, ket, tombol) {
    return '<div class="kosong"><span class="ikon-kotak">' + ikon(namaIkon, 28) + '</span><div class="tumpuk-4"><strong>' + esc(judul) + '</strong>' + (ket ? '<span class="kecil">' + ket + '</span>' : '') + '</div>' + (tombol || '') + '</div>';
  };
  ui.pil = function (teks, jenis) { return '<span class="pil ' + (jenis || '') + '">' + esc(teks) + '</span>'; };
  ui.progres = function (frac, jenis, label) {
    var p = Math.max(0, Math.min(1, frac || 0));
    return '<div class="bilah-progres ' + (jenis || '') + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(p * 100) + '"' + (label ? ' aria-label="' + esc(label) + '"' : '') + '><span' + (p ? '' : ' class="nol"') + ' style="width:' + (p * 100).toFixed(1) + '%"></span></div>';
  };
  ui.sakelar = function (id, nyala, label, gantiKunci) {
    return '<label class="sakelar"><input type="checkbox" role="switch" id="' + id + '"' + (nyala ? ' checked' : '') + ' data-ganti="' + gantiKunci + '" aria-label="' + esc(label) + '"><span></span></label>';
  };
  // Angka utama sebuah kartu. Nominal belasan miliar memakai ukuran yang lebih kecil supaya tetap satu baris di HP kecil.
  ui.besar = function (teks, kelas, sesudah, atribut) {
    return '<strong class="besar angka' + (teks.length > 15 ? ' panjang' : '') + (kelas ? ' ' + kelas : '') + '"' + (atribut || '') + '>' + teks + (sesudah || '') + '</strong>';
  };
  ui.barisMenu = function (o) {
    var tag = o.href ? 'a' : 'button';
    var atr = o.href ? ' href="' + o.href + '"' : ' type="button"' + (o.aksi ? ' data-aksi="' + o.aksi + '"' : '');
    return '<' + tag + ' class="baris-menu"' + atr + (o.atribut || '') + '>' +
      '<span class="ikon-bulat ' + (o.warna || '') + '">' + ikon(o.ikon || 'info', 20) + '</span>' +
      '<span class="teks"><span class="judul">' + esc(o.judul) + '</span>' + (o.ket ? '<span class="ket">' + o.ket + '</span>' : '') + '</span>' +
      (o.kanan || (o.href || o.aksi ? ikon('kanan', 20) : '')) + '</' + tag + '>';
  };
  ui.barisMenuSakelar = function (o) {
    return '<div class="baris-menu"><span class="ikon-bulat">' + ikon(o.ikon, 20) + '</span><span class="teks"><label class="judul" for="' + o.id + '">' + esc(o.judul) + '</label>' + (o.ket ? '<span class="ket">' + o.ket + '</span>' : '') + '</span>' + ui.sakelar(o.id, o.nyala, o.judul, o.ganti) + '</div>';
  };

  // Baris daftar. opsi.dompet === false: nama dompet tidak ditampilkan (misalnya di detail dompet itu sendiri).
  // opsi.tanggal === false: tanggalnya sudah menjadi judul kelompok di atasnya.
  // opsi.tujuan === false: daftarnya sudah milik satu tujuan, jadi nama tujuannya tidak diulang.
  function gabungKet(bagian) { return bagian.filter(Boolean).join(' · '); }
  function tanggalBaris(tanggal, opsi) { return opsi.tanggal === false ? '' : H.formatTanggal(tanggal, 'pendek'); }

  ui.barisTrx = function (t, opsi) {
    opsi = opsi || {};
    var masuk = t.jenis === 'masuk';
    var w = BP.cariDompet(t.dompetId);
    var nama = t.catatan || t.kategori;
    var ket = gabungKet([
      nama.toLowerCase() === t.kategori.toLowerCase() ? '' : t.kategori,
      tanggalBaris(t.tanggal, opsi),
      opsi.dompet === false || !w ? '' : w.dihapus ? 'Dompet dihapus' : BP.data.dompet.length > 1 ? w.nama : '',
      t.sumber === 'auto' ? 'Auto Catat' : t.sumber === 'split' ? 'Split bill' : ''
    ]) || (masuk ? 'Pemasukan' : 'Pengeluaran');
    return '<a class="baris-trx" href="#/catat?id=' + encodeURIComponent(t.id) + '">' +
      '<span class="ikon-bulat ' + (masuk ? '' : 'merah') + '">' + ikon(BP.ikonKategori(t.kategori, t.jenis), 20) + '</span>' +
      '<span class="teks"><span class="nama">' + esc(nama) + '</span><span class="ket">' + esc(ket) + '</span></span>' +
      '<span class="nominal ' + (masuk ? 'masuk' : 'keluar') + '">' + (masuk ? '+' : '−') + H.formatRupiah(t.nominal) + '</span></a>';
  };

  // Ikon dompet: bulat dengan warna pilihan pengguna. Dompet yang dihapus tampil abu-abu.
  ui.ikonDompet = function (w, ukuran) {
    var hapus = !w || w.dihapus;
    return '<span class="ikon-dompet dw-' + (hapus ? 'abu' : w.warna) + '" aria-hidden="true">' + ikon(hapus ? 'dompet' : w.ikon, ukuran || 20) + '</span>';
  };

  // Baris pindah. opsi.dompetId: sudut pandang satu dompet (detail dompet); kosong = sudut pandang buku kas.
  // Pindah bukan pemasukan atau pengeluaran, jadi nominalnya berwarna netral (F-01, F-05):
  // di detail dompet tetap bertanda +/− karena saldo dompet itu berubah; di buku kas tanpa tanda.
  // Pindah antardompet di sisi yang sama tampil redup karena tidak mengubah total buku kas.
  ui.barisPindah = function (p, opsi) {
    opsi = opsi || {};
    var jenis = BP.jenisPindah(p, opsi.peta), sisi = opsi.dompetId, nama, tanda = '';
    var kelas = jenis === 'antar' ? 'redup' : 'netral';
    var dari = BP.namaDompet(p.dari), ke = BP.namaDompet(p.ke);
    if (sisi ? p.dari === sisi : jenis === 'sisih') { nama = 'Ke ' + ke; if (sisi) tanda = '−'; }
    else if (sisi ? p.ke === sisi : jenis === 'ambil') { nama = 'Dari ' + dari; if (sisi) tanda = '+'; }
    else nama = dari + ' ke ' + ke;
    var g = p.tujuanId ? BP.cariTujuan(p.tujuanId) : null;
    var ket = gabungKet([BP.LABEL_PINDAH[jenis], tanggalBaris(p.tanggal, opsi), g && opsi.tujuan !== false ? 'Tujuan ' + g.nama : '', p.catatan]);
    return '<a class="baris-trx" href="#/pindah?id=' + encodeURIComponent(p.id) + '">' +
      '<span class="ikon-bulat netral">' + ikon('pindah', 20) + '</span>' +
      '<span class="teks"><span class="nama">' + esc(nama) + '</span><span class="ket">' + esc(ket) + '</span></span>' +
      '<span class="nominal ' + kelas + '">' + tanda + H.formatRupiah(p.nominal) + '</span></a>';
  };

  ui.barisPenyesuaian = function (x, opsi) {
    opsi = opsi || {};
    var ket = gabungKet([tanggalBaris(x.tanggal, opsi), opsi.dompetId ? '' : BP.namaDompet(x.dompetId), x.catatan]) || 'Saldo disamakan dengan aslinya';
    return '<button type="button" class="baris-trx" data-aksi="lembar-penyesuaian" data-id="' + esc(x.id) + '">' +
      '<span class="ikon-bulat netral">' + ikon('pensil', 20) + '</span>' +
      '<span class="teks"><span class="nama">Penyesuaian saldo</span><span class="ket">' + esc(ket) + '</span></span>' +
      '<span class="nominal netral">' + (x.selisih > 0 ? '+' : '−') + H.formatRupiah(Math.abs(x.selisih)) + '</span></button>';
  };

  ui.barisAktivitas = function (x, opsi) {
    if (x.jenis === 'trx') return ui.barisTrx(x.data, opsi && opsi.dompetId ? Object.assign({}, opsi, { dompet: false }) : opsi);
    return x.jenis === 'pindah' ? ui.barisPindah(x.data, opsi) : ui.barisPenyesuaian(x.data, opsi);
  };

  // Pemilih dompet: kartu bergambar. Mengetuknya membuka lembar berisi kartu dompet (BP.aksi['pilih-dompet']).
  // Nilainya disimpan di <select> tersembunyi, jadi formulir membaca dan mengubahnya seperti isian biasa.
  // o: { nama, label, labelDiAtas, judul, terpilih, ganti, saldo, ringkas, bolehDihapus, daftar, luarDulu, baru, bantuan }
  // Biasa (F-07): nama dompet, "label · di buku kas", saldo di kanan.
  // Ringkas (F-06, Catat): satu baris setinggi kolom tanggal: label, nama, saldo.
  // labelDiAtas: label tampil di atas kartu seperti isian lain di formulirnya.
  // judul: judul lembarnya (kosong = label + "dompet mana?").
  // daftar: hanya dompet ini yang ditawarkan (kosong = semua dompet aktif). luarDulu: dompet di luar buku kas di atas.
  // baru: { nilai, nama, ket } pilihan membuat dompet baru di luar buku kas. bantuan: id teks penjelas.
  // Dompet di luar buku kas: bingkai garis putus-putus. Dompet yang dipakai catatan lama tetap muncul walau diarsipkan.
  function opsiDompet(o) {
    if (o.daftar) return o.daftar;
    var daftar = BP.dompetAktif(), w0 = BP.cariDompet(o.terpilih);
    if (w0 && w0.arsip && !w0.dihapus) daftar = daftar.concat([w0]);
    return daftar;
  }
  // awal: true bila teksnya berdiri sendiri, false bila menyambung label di kartu ("Dari · di buku kas").
  function sisiDompet(w, baru, awal) {
    var s = !w ? (baru ? 'di luar buku kas' : '') : w.dihapus ? 'sudah dihapus'
      : (w.bukuKas ? 'di buku kas' : 'di luar buku kas') + (w.arsip ? ' · diarsipkan' : '');
    return !s ? '' : awal ? s.charAt(0).toUpperCase() + s.slice(1) : ' · ' + s;
  }
  function namaPilihan(w, baru) { return w ? (w.dihapus ? 'Dompet dihapus' : w.nama) : baru || 'Belum ada dompet'; }
  function saldoPilihan(w, saldo) { return w && !w.dihapus ? H.formatRupiah((saldo || BP.saldoDompet())[w.id] || 0) : ''; }
  function ikonPilihan(w, baru, ukuran) {
    return !w && baru ? '<span class="ikon-dompet dw-hijau" aria-hidden="true">' + ikon('tambah', ukuran || 20) + '</span>' : ui.ikonDompet(w, ukuran);
  }
  ui.pilihDompet = function (o) {
    var daftar = opsiDompet(o), baru = o.baru || null;
    var w = BP.cariDompet(o.terpilih);
    if (!w || (w.dihapus && !o.bolehDihapus)) w = baru ? null : daftar[0] || null;
    var pakaiBaru = !w && baru ? baru.nama : '';
    var id = 'pilih-' + o.nama;
    var opsi = daftar.map(function (x) {
      return '<option value="' + esc(x.id) + '"' + (w && x.id === w.id ? ' selected' : '') + '>' + esc(x.nama) + '</option>';
    }).join('');
    if (w && w.dihapus) opsi = '<option value="' + esc(w.id) + '" selected>Dompet dihapus</option>' + opsi;
    if (baru) opsi = '<option value="' + esc(baru.nilai) + '" data-baru data-ket="' + esc(baru.ket || '') + '"' + (w ? '' : ' selected') + '>' + esc(baru.nama) + '</option>' + opsi;
    var label = '<span class="label" id="' + id + '-label">' + esc(o.label) + '</span>';
    var nama = '<strong class="nama" id="' + id + '-nama">' + esc(namaPilihan(w, pakaiBaru)) + '</strong>';
    var isi = o.ringkas
      ? ikonPilihan(w, pakaiBaru, 16) + label + nama
      : ikonPilihan(w, pakaiBaru) + '<span class="teks">' + nama + '<span class="ket">' + (o.labelDiAtas ? '' : label) + '<span class="ket-sisi">' + esc(sisiDompet(w, pakaiBaru, o.labelDiAtas)) + '</span></span></span>';
    return (o.labelDiAtas ? '<div class="kolom">' + label : '') + '<div class="pilih-dompet' + (o.ringkas ? ' ringkas' : '') + ((w ? !w.bukuKas : pakaiBaru) ? ' luar' : '') + '" data-pilih-dompet>' +
      '<div class="isi-dompet">' + isi + '<span class="saldo angka" id="' + id + '-saldo">' + saldoPilihan(w, o.saldo) + '</span>' + ikon('bawah', 18) + '</div>' +
      '<select class="pilih-asli" name="' + o.nama + '" id="' + id + '" tabindex="-1" aria-hidden="true"' + (o.luarDulu ? ' data-luar-dulu' : '') + (o.ganti ? ' data-ganti="' + o.ganti + '"' : '') + '>' + opsi + '</select>' +
      '<button type="button" class="pilih-tombol" data-aksi="pilih-dompet" data-untuk="' + id + '"' + (o.judul ? ' data-judul="' + esc(o.judul) + '"' : '') + ' aria-haspopup="dialog" aria-labelledby="' + id + '-label ' + id + '-nama ' + id + '-saldo"' + (o.bantuan ? ' aria-describedby="' + o.bantuan + '"' : '') + '></button></div>' +
      (o.labelDiAtas ? (o.bantuan ? '<span class="bantuan" id="' + o.bantuan + '"></span>' : '') + '</div>' : '');
  };
  // Menyegarkan tampilan kartu setelah pilihan <select> berubah.
  BP.segarkanPilihDompet = function (sel) {
    var wadah = sel.closest && sel.closest('[data-pilih-dompet]');
    if (!wadah) return;
    var w = BP.cariDompet(sel.value), op = sel.options[sel.selectedIndex];
    var baru = !w && op && op.hasAttribute('data-baru') ? op.textContent : '';
    var ik = wadah.querySelector('.ikon-dompet');
    if (ik) ik.outerHTML = ikonPilihan(w, baru, wadah.classList.contains('ringkas') ? 16 : 20);
    var nama = wadah.querySelector('.nama'), sisi = wadah.querySelector('.ket-sisi'), s = wadah.querySelector('.saldo');
    if (nama) nama.textContent = namaPilihan(w, baru);
    if (sisi) sisi.textContent = sisiDompet(w, baru, !wadah.querySelector('.label'));
    if (s) s.textContent = saldoPilihan(w);
    wadah.classList.toggle('luar', !!(w ? !w.bukuKas : baru));
  };

  // Isi lembar pilih dompet, dibaca dari pilihan <select>-nya: kartu berwarna sesuai dompetnya, dikelompokkan
  // di buku kas dan di luar buku kas. Bahasa visualnya sama dengan kartu "Dompetmu" di Beranda.
  function saldoKartu(n) {
    var s = H.formatRupiah(n);
    return '<span class="saldo angka' + (s.length > 15 ? ' kecil-sekali' : s.length > 12 ? ' lebih-kecil' : '') + '">' + s + '</span>';
  }
  function kartuPilihan(sel, op, saldo) {
    var w = BP.cariDompet(op.value), baru = !w && op.hasAttribute('data-baru'), kini = op.value === sel.value;
    var ket = baru ? op.getAttribute('data-ket') : w && w.arsip && !w.dihapus ? 'Diarsipkan' : '';
    var kelas = 'kartu-pilihan ' + (baru ? 'dw-hijau baru' : 'dw-' + (!w || w.dihapus ? 'abu' : w.warna)) + (w && !w.bukuKas && !w.dihapus ? ' luar' : '');
    return '<button type="button" class="' + kelas + '" data-aksi="ambil-dompet" data-untuk="' + esc(sel.id) + '" data-nilai="' + esc(op.value) + '" aria-pressed="' + kini + '"' + (kini ? ' data-fokus' : '') + '>' +
      ikonPilihan(w, baru ? op.textContent : '') + '<span class="tanda" aria-hidden="true">' + ikon('centang', 14) + '</span>' +
      '<span class="teks"><span class="nama">' + esc(op.textContent) + '</span>' +
      (w && !w.dihapus ? saldoKartu(saldo[w.id] || 0) : '') +
      (ket ? '<span class="ket">' + esc(ket) + '</span>' : '') + '</span></button>';
  }
  ui.isiPilihDompet = function (sel) {
    var saldo = BP.saldoDompet(), dalam = [], luar = [], lain = [];
    Array.prototype.forEach.call(sel.options, function (op) {
      var w = BP.cariDompet(op.value);
      (!w || w.dihapus ? lain : w.bukuKas ? dalam : luar).push(kartuPilihan(sel, op, saldo));
    });
    var bagian = [['Di buku kas', dalam], ['Di luar buku kas', luar]];
    if (sel.hasAttribute('data-luar-dulu')) bagian.reverse();
    bagian = bagian.filter(function (b) { return b[1].length; });
    return (lain.length ? '<div class="kisi-pilihan">' + lain.join('') + '</div>' : '') + bagian.map(function (b, i) {
      var id = 'bagianPilihan' + i;
      return bagian.length > 1 || lain.length
        ? '<section class="tumpuk-8" aria-labelledby="' + id + '"><h3 class="judul-kecil" id="' + id + '">' + b[0] + '</h3><div class="kisi-pilihan">' + b[1].join('') + '</div></section>'
        : '<div class="kisi-pilihan">' + b[1].join('') + '</div>';
    }).join('');
  };

  // Pemilih bulan berupa tautan. batasAkhir: bulan terakhir yang boleh dipilih.
  ui.pilihBulan = function (rute, bulan, tambahanQuery) {
    var q = tambahanQuery ? '&' + tambahanQuery : '';
    var sebelum = H.tambahBulan(bulan, -1), sesudah = H.tambahBulan(bulan, 1);
    var bolehMaju = sesudah <= H.tambahBulan(BP.bulanIni(), 1);
    return '<div class="pilih-bulan"><a class="tombol-ikon" href="#/' + rute + '?bulan=' + sebelum + q + '" aria-label="Bulan sebelumnya, ' + H.namaBulan(sebelum) + '">' + ikon('kiri', 20) + '</a>' +
      '<strong aria-live="polite">' + H.namaBulan(bulan) + '</strong>' +
      '<a class="tombol-ikon" href="#/' + rute + '?bulan=' + sesudah + q + '" aria-label="Bulan berikutnya, ' + H.namaBulan(sesudah) + '"' + (bolehMaju ? '' : ' aria-disabled="true" tabindex="-1"') + '>' + ikon('kanan', 20) + '</a></div>';
  };

  ui.bulanDariQuery = function (q) {
    return (q && kunciBulanOk(q.bulan)) || BP.bulanIni();
  };

  ui.isianUang = function (o) {
    return '<label class="kolom"' + (o.idKolom ? ' id="' + o.idKolom + '"' : '') + '><span>' + esc(o.label) + '</span>' +
      '<span class="isian-awalan"><b>Rp</b><input class="isian" name="' + o.nama + '" id="' + (o.id || o.nama) + '" data-uang inputmode="numeric" autocomplete="off" enterkeyhint="done" placeholder="' + esc(o.placeholder || '0') + '" value="' + (o.nilai || o.tampilNol ? H.formatAngka(o.nilai) : '') + '"' + (o.wajib ? ' required' : '') + (o.ketik ? ' data-ubah="' + o.ketik + '"' : '') + (o.bantuan ? ' aria-describedby="' + (o.id || o.nama) + '-bantu"' : '') + '></span>' +
      (o.bantuan ? '<span class="bantuan" id="' + (o.id || o.nama) + '-bantu">' + o.bantuan + '</span>' : '') + '</label>';
  };

  // Grafik donat alokasi. pos: [{ label, nominal, warna }]
  ui.donat = function (pos, total, sub) {
    var r = 70, C = 2 * Math.PI * r, off = 0, s = '';
    var label = pos.map(function (p) { return p.label + ' ' + H.formatPersen(total > 0 ? p.nominal / total : 0); }).join(', ');
    pos.forEach(function (p) {
      var frac = total > 0 ? p.nominal / total : 0;
      if (frac <= 0) return;
      var len = Math.max(0.5, frac * C - (pos.length > 1 ? 2 : 0));
      var gaya = '--keliling:' + C.toFixed(2) + ';--tunda:' + Math.round(off / C * 800) + 'ms;--durasi:' + Math.max(80, Math.round(frac * 800)) + 'ms';
      s += '<circle class="segmen-donat" style="' + gaya + '" r="' + r + '" cx="88" cy="88" fill="none" stroke="var(--grafik-' + p.warna + ')" stroke-width="22" stroke-dasharray="' + len.toFixed(2) + ' ' + (C - len).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '" transform="rotate(-90 88 88)"><title>' + esc(p.label + ' ' + H.formatPersen(frac) + ' · ' + H.formatRupiah(p.nominal)) + '</title></circle>';
      off += frac * C;
    });
    var teksTotal = total >= 1e9 ? H.formatRingkas(total) : H.formatRupiah(total);
    return '<div class="donat-wrap"><svg class="donat" viewBox="0 0 176 176" role="img" aria-label="Grafik pembagian: ' + esc(label) + '">' +
      '<circle r="' + r + '" cx="88" cy="88" fill="none" stroke="var(--garis)" stroke-width="22" opacity=".35"/>' + s +
      '<text x="88" y="86" text-anchor="middle" font-size="15" font-weight="700">' + esc(teksTotal) + '</text>' +
      '<text x="88" y="106" text-anchor="middle" font-size="12" class="redup">' + esc(sub || '') + '</text></svg></div>';
  };

  // Isi pos Zakat & infak: zakatnya sudah tertutup, masih kurang, atau memang belum wajib.
  function ketPosZakat(p) {
    if (!p.wajibZakat) return 'Penghasilan di bawah nisab, jadi pos ini untuk infak dan sedekah';
    var zakat = 'Zakat penghasilan ' + BP.teksTarifZakat() + ' ' + H.formatRupiah(p.zakatPenuh);
    return p.kurangZakat > 0 ? zakat + ', kurang ' + H.formatRupiah(p.kurangZakat) + ' di pos ini' : zakat + (p.infak > 0 ? ' + infak ' + H.formatRupiah(p.infak) : '');
  }
  ui.legendaAlokasi = function (pos) {
    return '<div class="legenda">' + pos.map(function (p) {
      var ket = p.kunci === 'zakatInfak' ? ketPosZakat(p) : p.ket;
      return '<div class="pos"><span class="titik-warna w-' + p.warna + '"></span><div class="isi-penuh tumpuk-4">' +
        '<div class="baris-antara"><strong>' + esc(p.label) + '</strong><span class="baris" style="gap:8px"><strong class="angka">' + H.formatRupiah(p.nominal) + '</strong><span class="kecil redup angka persen-pos">' + H.formatPersen(p.persen) + '</span></span></div>' +
        '<span class="kecil redup">' + esc(ket) + '</span></div></div>';
    }).join('') + '</div>';
  };

  /* ================= Tema ================= */

  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  BP.temaEfektif = function () {
    var t = BP.data.pengaturan.tema;
    return t === 'terang' || t === 'gelap' ? t : (mq && mq.matches ? 'gelap' : 'terang');
  };
  BP.terapkanTema = function () {
    var ef = BP.temaEfektif();
    document.documentElement.setAttribute('data-tema', ef);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', ef === 'gelap' ? '#0f1715' : '#0e7c66');
    // Tombol tema di menu samping tidak ikut dirender ulang, jadi labelnya diperbarui di sini.
    document.querySelectorAll('[data-label-tema]').forEach(function (b) {
      b.setAttribute('aria-label', ef === 'gelap' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
      var teks = b.querySelector('[data-teks-tema]');
      if (teks) teks.textContent = ef === 'gelap' ? 'Mode terang' : 'Mode gelap';
    });
  };
  // Ganti tema dengan transisi: lingkaran melebar dari tombol yang ditekan (View Transitions),
  // atau peralihan warna halus bila browser belum mendukung.
  BP.gantiTema = function (temaBaru, titik, sesudah) {
    var sebelum = BP.temaEfektif();
    var nanti = temaBaru === 'terang' || temaBaru === 'gelap' ? temaBaru : (mq && mq.matches ? 'gelap' : 'terang');
    var ubah = function () {
      BP.data.pengaturan.tema = temaBaru;
      BP.simpan();
      BP.terapkanTema();
      segarkanTema();
      if (sesudah) sesudah();
    };
    var root = document.documentElement;
    // Tanpa animasi bila warna tidak berubah (misalnya menyalakan "ikuti perangkat" yang temanya sama).
    if (kurangiGerak() || sebelum === nanti) { ubah(); return; }
    if (document.startViewTransition) {
      var w = window.innerWidth, hh = window.innerHeight;
      var x = titik ? titik.x : w - 40, y = titik ? titik.y : 40;
      var r = Math.ceil(Math.hypot(Math.max(x, w - x), Math.max(y, hh - y)));
      root.classList.add('vt-tema');
      var vt;
      try { vt = document.startViewTransition(ubah); } catch (e) { root.classList.remove('vt-tema'); ubah(); return; }
      vt.ready.then(function () {
        root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 520, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' });
      }).catch(function () { /* abaikan */ });
      vt.finished.then(function () { root.classList.remove('vt-tema'); }, function () { root.classList.remove('vt-tema'); });
      return;
    }
    root.classList.add('transisi-tema');
    ubah();
    setTimeout(function () { root.classList.remove('transisi-tema'); }, 450);
  };
  BP.titikDari = function (el, e) {
    if (e && e.clientX && e.clientY) return { x: e.clientX, y: e.clientY };
    if (!el) return null;
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  // Warna mengikuti variabel CSS, jadi hanya halaman yang menyebut nama temanya yang perlu ditampilkan ulang.
  // Halaman lain dibiarkan supaya formulir yang sedang diisi tidak kosong lagi.
  function segarkanTema() {
    if (['beranda', 'pengaturan'].indexOf(parseHash().path) >= 0) BP.renderUlang();
  }
  if (mq) {
    var gantiSistem = function () { if (BP.data && BP.data.pengaturan.tema === 'otomatis') { BP.terapkanTema(); segarkanTema(); } };
    if (mq.addEventListener) mq.addEventListener('change', gantiSistem); else if (mq.addListener) mq.addListener(gantiSistem);
  }

  /* ================= Navigasi ================= */

  function parseHash(dari) {
    var mentah = dari != null ? String(dari) : (location.hash || ''), h;
    try { h = decodeURI(mentah); } catch (e) { h = mentah; }
    h = h.replace(/^#\/?/, '');
    var i = h.indexOf('?');
    var path = (i >= 0 ? h.slice(0, i) : h).replace(/\/+$/, '');
    var q = {};
    if (i >= 0) {
      h.slice(i + 1).split('&').forEach(function (bagian) {
        if (!bagian) return;
        var j = bagian.indexOf('=');
        var k = j >= 0 ? bagian.slice(0, j) : bagian;
        var v = j >= 0 ? bagian.slice(j + 1) : '';
        try { q[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) { q[k] = v; }
      });
    }
    return { path: path || 'beranda', q: q };
  }
  BP.parseHash = parseHash;

  /* Riwayat dan tombol kembali
     Riwayat browser disusun sama persis dengan tumpukan halaman di aplikasi, supaya tombol kembali HP,
     tombol kembali browser, dan panah kembali di bilah atas selalu menuju tempat yang sama.
       kedalaman 0   dasar: penjaga keluar. Tiba di sini lewat tombol kembali = muncul pesan
                     "Tekan kembali sekali lagi untuk keluar"; tekan sekali lagi = keluar aplikasi.
       kedalaman 1   Beranda
       kedalaman 2   tab utama lain (Catat, Budget, Zakat, Lainnya) atau halaman yang dibuka dari Beranda
       kedalaman 3+  halaman yang dibuka dari halaman lain (Academy dari Lainnya, dan seterusnya)
     Aturan:
       - Ganti bulan, sub-tab, atau saringan di halaman yang sama menimpa entri, tidak menambah.
         Langkah pengenalan (#/awal?l=2) dihitung sebagai halaman sendiri, jadi kembali = langkah sebelumnya.
       - Tab utama selalu berdiri di atas Beranda, jadi kembali dari tab mana pun menuju Beranda.
       - Membuka halaman yang sudah ada di bawahnya (misalnya "Kembali ke Academy") sama dengan mundur ke sana,
         asalkan isinya juga sama: Ringkasan satu dompet bukan Ringkasan buku kas.
     Bila riwayat browser tidak bisa dipakai (bingkai pratinjau), tumpukan tetap dijaga di memori. */
  var RIWAYAT_V = 2;
  var TAB_UTAMA = ['beranda', 'catat', 'budget', 'zakat', 'lainnya'];
  var PESAN_KELUAR = 'Tekan kembali sekali lagi untuk keluar';
  var dKini = 1, rantaiKini = [], hashKini = '#/beranda';
  var riwayatMacet = false, tunggu = null, antre = null, abaikanHash = null;

  // Kunci halaman di tumpukan. Mengubah transaksi, Catat dari detail dompet, dan mengubah catatan pindah
  // adalah layar turunan (bukan tab Catat), jadi kembali dari sana menuju halaman asalnya.
  function kunciJalur(hash) {
    var r = parseHash(hash);
    if (r.path === 'catat' && r.q.id) return 'catat?ubah';
    if (r.path === 'catat' && r.q.dompet) return 'catat?dompet';
    if (r.path === 'pindah' && r.q.id) return 'pindah?ubah';
    if (r.path === 'awal') return 'awal?' + (r.q.l || '1');
    return r.path;
  }
  // Halaman yang sama dengan isi yang sama: dompet, transaksi, tujuan, atau artikelnya juga sama.
  function samaIsi(a, b) {
    if (kunciJalur(a) !== kunciJalur(b)) return false;
    var x = parseHash(a).q, y = parseHash(b).q;
    return ['id', 'dompet', 'tujuan', 'trx', 'k', 'periode'].every(function (p) { return (x[p] || '') === (y[p] || ''); });
  }
  // Samakan penulisan hash dengan location.hash (spasi dan tanda khusus disandikan), supaya bisa dibandingkan.
  function normal(hash) {
    var h = String(hash || '');
    if (!h || h === '#' || h === '#/') return '#/beranda';
    try { return new URL(h, 'https://budgetplus.invalid/').hash || h; } catch (e) { return h; }
  }
  function hashSekarang() { return normal(location.hash); }
  function bacaStatus() {
    var st = null;
    try { st = window.history.state; } catch (e) { st = null; }
    return st && st.bp === RIWAYAT_V && typeof st.d === 'number' ? st : null;
  }
  function daftar(x) { return Object.prototype.toString.call(x) === '[object Array]' ? x.slice() : []; }
  function setKini(d, rantai, hash) { dKini = d; rantaiKini = daftar(rantai); hashKini = hash; }
  // Halaman di kedalaman 1..dKini (dasar tidak ikut).
  function tumpukan() { return dKini < 1 ? [] : rantaiKini.concat([hashKini]); }

  // cara: 'dorong' membuat entri baru, 'ganti' menimpa entri sekarang.
  // lapis: entri milik lembar atau dialog (lihat bagian Lapisan).
  function tulisRiwayat(cara, hash, d, rantai, lapis) {
    if (!riwayatMacet) {
      try {
        var st = { bp: RIWAYAT_V, d: d, rantai: rantai };
        if (lapis) st.lapis = true;
        if (cara === 'dorong') window.history.pushState(st, '', hash);
        else window.history.replaceState(st, '', hash);
        return;
      } catch (e) { riwayatMacet = true; }
    }
    // Riwayat terkunci: cukup ubah alamat tanpa menambah entri.
    if (location.hash !== hash) {
      abaikanHash = hash;
      try { location.replace(hash); } catch (e) { abaikanHash = null; }
    }
  }

  // Tumpukan tujuan saat membuka hash. cara 'buka' = halaman baru di atas, 'ganti' = menggantikan halaman ini,
  // 'atas' = halaman setingkat tab utama (menu samping di layar lebar).
  function tumpukanTujuan(hash, cara) {
    var S = tumpukan();
    var kunci = kunciJalur(hash);
    if (!S.length || kunci === 'beranda') return [hash];
    if (cara === 'atas' || TAB_UTAMA.indexOf(kunci) >= 0) return [kunciJalur(S[0]) === 'beranda' ? S[0] : '#/beranda', hash];
    // Halaman yang sama (hanya query berubah): timpa. Halaman yang sudah ada di bawahnya: mundur ke sana.
    if (kunciJalur(S[S.length - 1]) === kunci) return S.slice(0, -1).concat([hash]);
    for (var i = S.length - 2; i >= 0; i--) {
      if (samaIsi(S[i], hash)) return S.slice(0, i).concat([hash]);
    }
    return cara === 'ganti' ? S.slice(0, -1).concat([hash]) : S.concat([hash]);
  }

  // Menyesuaikan riwayat browser dengan tumpukan tujuan Sb (kedalaman 1..m), lalu menampilkan halamannya.
  function terapkan(Sb) {
    var S = tumpukan(), n = S.length, m = Sb.length, k = 0;
    while (k < n && k < m && S[k] === Sb[k]) k++;
    if (k === n && k === m) { BP.render(); return; }
    var arah = m > n ? 1 : m < n ? -1 : 0;
    if (riwayatMacet) { pasangLangsung(Sb, arah); return; }
    // Mundur dulu bila tumpukan tujuan bercabang di bawah halaman sekarang.
    var landas = k === m ? m : k + 1;
    if (landas < n) {
      mundurKe(landas, function () { lanjutkan(Sb, landas, arah); }, function () { pasangLangsung(Sb, arah); });
      return;
    }
    lanjutkan(Sb, n, arah);
  }
  // Sekarang di kedalaman d: timpa entri ini dengan tujuan, lalu dorong sisanya.
  function lanjutkan(Sb, d, arah) {
    var m = Sb.length;
    if (d >= 1) tulisRiwayat('ganti', Sb[d - 1], d, Sb.slice(0, d - 1));
    for (var j = d + 1; j <= m; j++) tulisRiwayat('dorong', Sb[j - 1], j, Sb.slice(0, j - 1));
    setKini(m, Sb.slice(0, -1), Sb[m - 1]);
    BP.render({ dariNavigasi: true, arah: arah });
  }
  // Riwayat tidak bisa dipakai: pindah langsung, tumpukan cukup dicatat di memori.
  function pasangLangsung(Sb, arah) {
    var m = Sb.length;
    tulisRiwayat('ganti', Sb[m - 1], m, Sb.slice(0, -1));
    setKini(m, Sb.slice(0, -1), Sb[m - 1]);
    BP.render({ dariNavigasi: true, arah: arah });
  }
  // lapis: true bila yang ditinggalkan hanya entri lembar yang ditutup, halamannya tetap.
  function mundurKe(dTujuan, berhasil, gagal, lapis) {
    var token = { d: dTujuan, lapis: !!lapis, berhasil: function () { berhasil(); jalankanAntrean(); } };
    function macet() { tunggu = null; riwayatMacet = true; gagal(); jalankanAntrean(); }
    tunggu = token;
    try { window.history.go(dTujuan - dKini); } catch (e) { macet(); return; }
    // Bila riwayat tidak bergerak (WebView tertentu), pindah langsung dan jangan pakai riwayat lagi di sesi ini.
    setTimeout(function () { if (tunggu === token) macet(); }, 1200);
  }
  // Perintah pindah halaman yang datang saat history.go belum selesai dijalankan sesudahnya, bukan dibuang.
  function jalankanAntrean() {
    if (tunggu || !antre) return;
    var f = antre;
    antre = null;
    f();
  }

  // Di dasar: pasang lagi Beranda di atasnya supaya tombol kembali berikutnya kembali memunculkan pesan keluar.
  function pasangPenjaga() {
    if (dKini >= 1) return;
    if (!riwayatMacet) tulisRiwayat('dorong', hashKini, 1, []);
    setKini(1, [], hashKini);
  }

  /* Lapisan: dialog konfirmasi dan lembar pilihan.
     Saat lapisan terbuka, riwayat mendapat satu entri tambahan dengan alamat yang sama. Tombol kembali HP
     cukup menutup lapisan dan halaman di bawahnya tetap. Lapisan yang ditutup dari dalam (tombol, Esc,
     ketuk latar) membuang entri itu lebih dulu, baru menjalankan langkah berikutnya (misalnya pindah halaman). */
  var lapisan = null;
  var menutup = null; // lapisan yang sudah diminta tutup, tinggal menunggu peristiwa 'close' dialognya
  function bukaLapisan(tutupTampilan) {
    var m = { tutup: tutupTampilan, entri: false, lanjut: null };
    if (!riwayatMacet && !tunggu && dKini >= 1) {
      var S = tumpukan();
      tulisRiwayat('dorong', hashKini, S.length + 1, S, true);
      if (!riwayatMacet) { setKini(S.length + 1, S, hashKini); m.entri = true; }
    }
    lapisan = m;
    return m;
  }
  // Dipanggil sekali setiap lapisan selesai tertutup (peristiwa 'close' dialog).
  function selesaiLapisan(m, lalu) {
    if (lapisan === m) lapisan = null;
    if (menutup === m) menutup = null;
    var lanjut = function () {
      if (lalu) lalu();
      if (m.lanjut) { var f = m.lanjut; m.lanjut = null; f(); }
    };
    if (m.entri) { m.entri = false; mundurKe(dKini - 1, lanjut, lanjut, true); }
    else lanjut();
  }
  // Menutup lapisan yang terbuka, lalu menjalankan lanjut setelah entri riwayatnya dibuang.
  // Perintah yang datang saat lapisannya sedang ditutup ikut menunggu.
  BP.tutupLapisan = function (lanjut) {
    var m = lapisan || menutup;
    if (!m) { if (lanjut) lanjut(); return; }
    if (lanjut) {
      var lalu = m.lanjut;
      m.lanjut = lalu ? function () { lalu(); lanjut(); } : lanjut;
    }
    if (menutup === m) return;
    lapisan = null;
    menutup = m;
    m.tutup();
  };
  BP.adaLapisan = function () { return !!lapisan; };

  function tutupDialog() {
    if (lapisan) lapisan.entri = false;
    var dlg = document.querySelector('dialog[open]');
    if (dlg) tutupDialogDengan(dlg, '');
  }

  // Tombol kembali/maju browser atau HP, history.back(), atau alamat diubah langsung.
  function saatRiwayat() {
    var h = hashSekarang();
    if (abaikanHash !== null) {
      var abaikan = normal(abaikanHash) === h;
      abaikanHash = null;
      if (abaikan) return;
    }
    var st = bacaStatus();
    if (st) {
      if (tunggu) {
        var t = tunggu;
        if (st.d === t.d) { tunggu = null; setKini(st.d, st.rantai, h); t.berhasil(); return; }
        // Peristiwa kembar (hashchange sesudah popstate) dari entri sekarang: tetap menunggu mundur selesai.
        if (st.d === dKini && h === hashKini) return;
        tunggu = antre = null;
      }
      if (st.d === dKini && h === hashKini) return; // peristiwa kembar (popstate lalu hashchange)
      // Tombol kembali saat lapisan terbuka: cukup tutup lapisannya, halaman tidak berpindah.
      var mL = lapisan || menutup;
      if (mL && mL.entri && st.d === dKini - 1 && h === hashKini) {
        mL.entri = false;
        setKini(st.d, st.rantai, h);
        if (lapisan === mL) mL.tutup();
        return;
      }
      var dLama = dKini, hLama = hashKini;
      tutupDialog();
      if (st.lapis) {
        // Tombol maju menuju entri lembar yang sudah ditutup: tidak ada yang bisa dibuka lagi, jadi mundur.
        setKini(st.d, st.rantai, h);
        if (h !== hLama) BP.render({ dariNavigasi: true, arah: 1 });
        tinggalkanEntriLembar();
        return;
      }
      if (st.d === 0) {
        if (dLama === 1) {
          // Kembali dari Beranda: halaman tetap seperti semula, cukup tampilkan pesan keluar.
          tulisRiwayat('ganti', hLama, 0, []);
          setKini(0, [], hLama);
        } else {
          setKini(0, [], h);
          BP.render({ dariNavigasi: true, arah: -1 });
        }
        BP.toast(PESAN_KELUAR);
        return;
      }
      setKini(st.d, st.rantai, h);
      if (h !== hLama) BP.render({ dariNavigasi: true, arah: st.d < dLama ? -1 : 1 });
      return;
    }
    if (h === hashKini) return;
    var lama = null;
    try { lama = window.history.state; } catch (e) { lama = null; }
    if (lama && typeof lama.bpIdx === 'number') {
      // Entri dari versi aplikasi sebelum pembaruan: jadikan dasar (Beranda).
      tulisRiwayat('ganti', '#/beranda', 0, []);
      setKini(0, [], '#/beranda');
      BP.render({ dariNavigasi: true, arah: -1 });
      BP.toast(PESAN_KELUAR);
      return;
    }
    // Alamat diubah langsung (bilah alamat atau tautan biasa): browser sudah membuat entri baru, isi statusnya.
    var Sb = tumpukan().concat([h]);
    tulisRiwayat('ganti', h, Sb.length, Sb.slice(0, -1));
    setKini(Sb.length, Sb.slice(0, -1), h);
    BP.render({ dariNavigasi: true, arah: 1 });
  }

  function tinggalkanEntriLembar() { mundurKe(dKini - 1, function () {}, function () {}, true); }

  function mulaiRiwayat() {
    riwayatMacet = !!window.BP_PRATINJAU;
    try { if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'; } catch (e) { /* abaikan */ }
    var h = hashSekarang();
    var st = bacaStatus();
    if (st) { // muat ulang: lanjutkan dari entri ini
      setKini(st.d, st.rantai, h);
      return !!st.lapis;
    }
    // Buka baru: dasar + Beranda, ditambah halaman tujuan bila aplikasi dibuka langsung ke halaman lain.
    var Sb = kunciJalur(h) === 'beranda' ? [h] : ['#/beranda', h];
    if (!riwayatMacet) {
      tulisRiwayat('ganti', Sb[0], 0, []);
      for (var j = 1; j <= Sb.length; j++) tulisRiwayat('dorong', Sb[j - 1], j, Sb.slice(0, j - 1));
    } else tulisRiwayat('ganti', h, Sb.length, Sb.slice(0, -1));
    setKini(Sb.length, Sb.slice(0, -1), h);
  }

  // opsi.atas: buka sebagai halaman setingkat tab utama (kembali dari sana langsung ke Beranda).
  BP.ke = function (hash, opsi) {
    if (tunggu) { antre = function () { BP.ke(hash, opsi); }; return; }
    if (lapisan || menutup) { BP.tutupLapisan(function () { BP.ke(hash, opsi); }); return; }
    hash = normal(hash);
    pasangPenjaga();
    terapkan(tumpukanTujuan(hash, opsi && opsi.atas ? 'atas' : 'buka'));
  };
  BP.ganti = function (hash) {
    if (tunggu) { antre = function () { BP.ganti(hash); }; return; }
    if (lapisan || menutup) { BP.tutupLapisan(function () { BP.ganti(hash); }); return; }
    hash = normal(hash);
    if (dKini < 1) { tulisRiwayat('ganti', hash, 0, []); hashKini = hash; BP.render(); return; }
    terapkan(tumpukanTujuan(hash, 'ganti'));
  };
  // Halaman yang dituju tombol kembali di halaman ini: halaman asal bila diketahui, kalau tidak halaman induknya.
  BP.tujuanKembali = function (cadangan) {
    return rantaiKini.length ? rantaiKini[rantaiKini.length - 1] : (cadangan || '#/beranda');
  };
  BP.kembali = function (cadangan) {
    // Ketukan ganda pada panah kembali cukup mundur satu halaman. Selama menunggu lembar tertutup, mundurnya menyusul.
    if (tunggu) { if (tunggu.lapis && !antre) antre = function () { BP.kembali(cadangan); }; return; }
    if (lapisan || menutup) { BP.tutupLapisan(function () { BP.kembali(cadangan); }); return; }
    if (dKini >= 2 && rantaiKini.length) { terapkan(rantaiKini.slice()); return; }
    BP.ganti(cadangan || '#/beranda');
  };
  // Untuk uji otomatis.
  BP.statusRiwayat = function () { return { d: dKini, rantai: rantaiKini.slice(), hash: hashKini, macet: riwayatMacet }; };

  var main, bilah, utama;
  var URUTAN_TAB = ['beranda', 'catat', 'budget', 'zakat', 'lainnya'];
  BP.URUTAN_TAB = URUTAN_TAB;
  function indeksTab(path, q) { return path === 'catat' && q && (q.id || q.dompet) ? -1 : URUTAN_TAB.indexOf(path); }
  BP.indeksTab = indeksTab;
  var tabSebelum = -1, jalurSebelum = null, kelasLama = null, sudahHitung = false;

  function kurangiGerak() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }
  BP.kurangiGerak = kurangiGerak;
  // nav bisa berisi beberapa kunci dipisah spasi, misalnya "budget budget-alokasi"
  // (navigasi bawah menandai "budget", menu samping menandai "budget-alokasi").
  function tandaiNav(nav) {
    var kunci = String(nav || '').split(' ');
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      if (kunci.indexOf(a.getAttribute('data-nav')) >= 0) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  BP.render = function (opsi) {
    opsi = opsi || {};
    var r = parseHash();
    if (!BP.data.profil.selesai && r.path !== 'awal' && r.path !== 'privasi') {
      BP.ganti('#/awal');
      return;
    }
    var animasi = null;
    if (!opsi.tetapGulir) {
      var it = indeksTab(r.path, r.q);
      if (it >= 0 && tabSebelum >= 0 && it !== tabSebelum) animasi = it > tabSebelum ? 'dari-kanan' : 'dari-kiri';
      else if (r.path === jalurSebelum) animasi = 'pudar'; // hanya query yang berubah: sub-tab, bulan, saringan
      else if (opsi.arah === -1) animasi = 'mundur';
      else if (opsi.arah === 1) animasi = 'maju';
      else animasi = 'pudar';
    }
    var fn = BP.halaman[r.path] || BP.halaman.tidakAda;
    var h;
    try {
      h = fn(r.q) || {};
    } catch (e) {
      if (window.console) console.error(e);
      h = { judul: 'Terjadi kesalahan', kembali: '#/beranda', html: ui.kosong('peringatan', 'Layar ini gagal dibuka', 'Coba kembali ke Beranda. Bila terus terjadi, cadangkan data lalu laporkan ke kontak pengaduan.', '<a class="tombol tombol-primer" href="#/beranda">Ke Beranda</a>') };
    }
    if (h.alihkan) { BP.ganti(h.alihkan); return; }
    var y = window.scrollY;
    if (h.kembali) {
      bilah.hidden = false;
      bilah.innerHTML = '<a class="tombol-ikon" href="' + esc(BP.tujuanKembali(h.kembali)) + '" data-aksi="kembali" aria-label="Kembali">' + ikon('kembali') + '</a><h1>' + esc(h.judul) + '</h1>' + (h.aksiAtas || '');
    } else if (h.judulAtas) {
      bilah.hidden = false;
      bilah.innerHTML = '<h1 style="padding-left:8px">' + esc(h.judul) + '</h1>' + (h.aksiAtas || '');
    } else {
      bilah.hidden = true;
      bilah.innerHTML = '';
    }
    if (utama && (utama.style.transform || utama.style.opacity)) {
      utama.style.transition = 'none';
      utama.style.transform = '';
      utama.style.opacity = '';
    }
    main.removeAttribute('data-anim');
    formDisentuh = false;
    hariTampil = hariIni();
    main.innerHTML = kotakPenyimpanan(r.path) + (h.html || '');
    document.title = (h.judul ? h.judul + ' · ' : '') + 'Budget+';
    document.body.classList.toggle('tanpa-nav', !!h.tanpaNav);
    document.body.classList.toggle('layar-penuh', !!h.layarPenuh);
    if (kelasLama) document.body.classList.remove(kelasLama);
    if (h.kelasHalaman) document.body.classList.add(h.kelasHalaman);
    kelasLama = h.kelasHalaman || null;
    if (animasi && !kurangiGerak()) main.setAttribute('data-anim', animasi);
    if (!opsi.tetapGulir) { tabSebelum = indeksTab(r.path, r.q); jalurSebelum = r.path; }
    tandaiNav(h.nav || r.path);
    if (opsi.tetapGulir) window.scrollTo(0, y);
    else {
      window.scrollTo(0, 0);
      // Fokus pindah ke isi hanya setelah pengguna berinteraksi (bukan saat halaman baru dimuat).
      var sudahAktif = !navigator.userActivation || navigator.userActivation.hasBeenActive;
      if (opsi.dariNavigasi && sudahAktif) { try { main.focus({ preventScroll: true }); } catch (e) { main.focus(); } }
    }
    if (h.setelah) {
      try { h.setelah(main, r.q); } catch (e) { if (window.console) console.error(e); }
    }
    if (animasi && !sudahHitung && !kurangiGerak()) sudahHitung = hitungNaik(main);
  };

  // Angka saldo naik dari nol saat aplikasi pertama dibuka (sekali per sesi).
  function hitungNaik(wadah) {
    var el = wadah.querySelectorAll('[data-hitung]');
    if (!el.length || !window.requestAnimationFrame) return false;
    var mulai = null, lama = 700;
    var target = Array.prototype.map.call(el, function (x) { return Number(x.getAttribute('data-hitung')) || 0; });
    function langkah(t) {
      if (mulai === null) mulai = t;
      var p = Math.min(1, (t - mulai) / lama), e = 1 - Math.pow(1 - p, 3);
      el.forEach(function (x, i) { if (x.isConnected) x.textContent = H.formatRupiah(Math.round(target[i] * e)); });
      if (p < 1) window.requestAnimationFrame(langkah);
    }
    window.requestAnimationFrame(langkah);
    return true;
  }

  BP.renderUlang = function () { BP.render({ tetapGulir: true }); };

  // Peringatan di atas halaman: penyimpanan bermasalah, atau data lama yang tidak bisa dibaca.
  function kotakPenyimpanan(path) {
    var isi = peringatanSimpan();
    if (!isi && BP.adaDataRusak && ['awal', 'beranda', 'pengaturan'].indexOf(path) >= 0) {
      isi = 'Data lama di browser ini rusak dan tidak bisa dibaca, jadi Budget+ mulai dari kosong. Salinannya masih disimpan. Punya berkas cadangan? ' +
        '<button type="button" class="tautan" data-aksi="pulihkan">Pulihkan dari cadangan</button><br>' +
        '<button type="button" class="tautan" data-aksi="unduh-rusak">Unduh salinan</button> · <button type="button" class="tautan" data-aksi="buang-rusak">Hapus salinan</button>';
    }
    return isi ? '<div style="margin:8px 0">' + ui.kotakInfo(isi, 'peringatan') + '</div>' : '';
  }
  BP.aksi['unduh-rusak'] = function () { BP.unduhDataRusak(); };
  BP.aksi['buang-rusak'] = function () {
    BP.tanya({ judul: 'Hapus salinan data rusak?', isi: 'Sesudah dihapus, isinya tidak bisa diselamatkan lagi. Catatanmu yang sekarang tidak berubah.', ya: 'Hapus salinan', bahaya: true })
      .then(function (ok) { if (ok) { BP.buangDataRusak(); BP.renderUlang(); } });
  };

  // Formulir yang sudah diisi sebagian tidak ditampilkan ulang oleh perubahan dari luar (tab lain atau ganti hari).
  var formDisentuh = false, hariTampil = null;
  function tandaiSentuh(e) { if (main && e.target.closest && e.target.closest('form') && main.contains(e.target)) formDisentuh = true; }

  // Aplikasi yang dibiarkan terbuka sampai ganti hari: "hari ini", tanggal bawaan, dan pengingat ikut berganti.
  function periksaHari() {
    var kini = hariIni(), lama = hariTampil;
    if (document.hidden || !lama || lama === kini) return;
    if (!formDisentuh && !lapisan) { BP.renderUlang(); return; }
    hariTampil = kini;
    var adaTanggalLama = Array.prototype.some.call(main.querySelectorAll('input[type="date"]'), function (x) { return x.value === lama; });
    Array.prototype.forEach.call(main.querySelectorAll('.pilih-asli'), BP.segarkanPilih); // "Hari ini" jadi "Kemarin"
    if (adaTanggalLama) BP.toast('Hari sudah berganti. Isian ini masih bertanggal ' + H.formatTanggal(lama, 'pendek') + '.');
  }

  /* ================= Isian rupiah ================= */

  // tempel: teksnya ditempel atau diisi otomatis, jadi sen dan satuan ikut dibaca ("Rp50.000,00", "1,5 jt").
  function formatUang(el, tempel) {
    var v = el.value;
    var pos = el.selectionStart == null ? v.length : el.selectionStart;
    var digitSebelum = v.slice(0, pos).replace(/\D/g, '').length;
    var digit = v.replace(/\D/g, '');
    var baru = digit === '' ? '' : H.formatAngka(H.parseAngka(tempel ? v : digit));
    if (baru === v) return;
    el.value = baru;
    var i = 0, c = 0;
    var target = Math.min(digitSebelum, baru.replace(/\D/g, '').length);
    while (i < baru.length && c < target) { if (/\d/.test(baru[i])) c++; i++; }
    try { if (document.activeElement === el) el.setSelectionRange(i, i); } catch (e) { /* abaikan */ }
  }
  BP.formatUang = formatUang;
  // Huruf nominal di Catat dan Pindah mengecil bila angkanya panjang, supaya digit terakhir tidak terpotong (CSS: --n).
  BP.ukurNominal = function (inp) {
    inp.parentNode.style.setProperty('--n', String(inp.value.length || 1));
  };
  BP.nilaiUang = function (el) { return el ? H.parseAngka(el.value) : 0; };

  /* ================= Dialog dan toast ================= */

  var waktuToast;
  BP.toast = function (pesan, namaIkon) {
    var el = document.getElementById('toast');
    if (!el || baruGagal) return;
    el.classList.remove('tampil');
    void el.offsetWidth;
    el.innerHTML = (namaIkon ? ikon(namaIkon, 18) : '') + '<span>' + esc(pesan) + '</span>';
    el.classList.toggle('berikon', !!namaIkon);
    el.classList.add('tampil');
    clearTimeout(waktuToast);
    // Pesan panjang tampil lebih lama supaya sempat terbaca.
    waktuToast = setTimeout(function () { el.classList.remove('tampil'); }, Math.max(3500, String(pesan).length * 50));
  };

  // Browser lama tanpa <dialog> (misalnya Safari sebelum 15.4): lembar ditampilkan sebagai kotak biasa di atas latar gelap.
  function bukaDialog(dlg) {
    if (typeof dlg.showModal === 'function') { dlg.showModal(); return; }
    dlg.setAttribute('open', '');
    document.body.classList.add('dialog-lama');
  }
  function tutupDialogDengan(dlg, nilai) {
    if (typeof dlg.showModal === 'function') { try { dlg.close(nilai); } catch (e) { /* sudah tertutup */ } return; }
    if (!dlg.hasAttribute('open')) return;
    dlg.returnValue = nilai || '';
    dlg.removeAttribute('open');
    document.body.classList.remove('dialog-lama');
    dlg.dispatchEvent(new Event('close'));
  }
  function dialogTerbuka(dlg) { return !!dlg && dlg.hasAttribute('open'); }

  BP.tanya = function (o) {
    if (lapisan || menutup) return new Promise(function (selesai) { BP.tutupLapisan(function () { BP.tanya(o).then(selesai); }); });
    return new Promise(function (selesai) {
      var dlg = document.getElementById('dialog');
      dlg.className = '';
      dlg.innerHTML = '<form class="dialog-isi" novalidate>' +
        '<h2 id="judulDialog">' + esc(o.judul) + '</h2>' +
        (o.isi ? '<p class="redup">' + o.isi + '</p>' : '') +
        (o.ketik ? '<label class="kolom"><span>Ketik ' + esc(o.ketik) + ' untuk melanjutkan</span><input class="isian" id="ketikDialog" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>' : '') +
        '<div class="aksi-dua"><button type="button" class="tombol tombol-garis" value="batal">' + esc(o.tidak || 'Batal') + '</button>' +
        '<button type="submit" class="tombol ' + (o.bahaya ? 'tombol-bahaya-isi' : 'tombol-primer') + '" value="ya" id="yaDialog"' + (o.ketik ? ' disabled' : '') + '>' + esc(o.ya || 'Ya') + '</button></div></form>';
      dlg.setAttribute('aria-labelledby', 'judulDialog');
      if (o.ketik) {
        var inp = dlg.querySelector('#ketikDialog');
        inp.addEventListener('input', function () { dlg.querySelector('#yaDialog').disabled = inp.value.trim().toUpperCase() !== o.ketik; });
      }
      // "Batal" bukan tombol kirim, jadi Enter di kolom ketik berarti melanjutkan.
      dlg.querySelector('[value="batal"]').addEventListener('click', function () { tutupDialogDengan(dlg, 'batal'); });
      dlg.querySelector('form').addEventListener('submit', function (e) {
        e.preventDefault();
        if (!dlg.querySelector('#yaDialog').disabled) tutupDialogDengan(dlg, 'ya');
      });
      dlg.returnValue = '';
      var m = bukaLapisan(function () { tutupDialogDengan(dlg, ''); });
      dlg.addEventListener('close', function () {
        var ya = dlg.returnValue === 'ya';
        if (!ya) bukaKunciForm();
        selesaiLapisan(m, function () { selesai(ya); });
      }, { once: true });
      bukaDialog(dlg);
      var f = dlg.querySelector(o.ketik ? '#ketikDialog' : '.tombol-garis');
      if (f) f.focus();
    });
  };

  // Lembar pilihan: menu titik tiga dan konfirmasi bertingkat (F-13 s.d. F-23).
  // o: { judul, isi (HTML), setelah(dlg) }. Isinya bisa diganti tanpa menutup lembar lewat BP.isiLembar(o).
  function isiLembar(dlg, o) {
    dlg.className = 'lembar';
    dlg.innerHTML = '<div class="dialog-isi">' + (o.judul ? '<h2 id="judulDialog">' + esc(o.judul) + '</h2>' : '') + (o.isi || '') + '</div>';
    dlg.setAttribute('aria-labelledby', 'judulDialog');
    if (o.setelah) { try { o.setelah(dlg); } catch (e) { if (window.console) console.error(e); } }
    var f = dlg.querySelector('[data-fokus]') || dlg.querySelector('button, a[href], input, select');
    if (f) { try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); } }
  }
  BP.lembar = function (o) {
    var dlg = document.getElementById('dialog');
    if (!dlg) return;
    if (lapisan || menutup) { BP.tutupLapisan(function () { BP.lembar(o); }); return; }
    dlg.returnValue = '';
    var m = bukaLapisan(function () { tutupDialogDengan(dlg, ''); });
    dlg.addEventListener('close', function () { selesaiLapisan(m); }, { once: true });
    dlg.innerHTML = '';
    bukaDialog(dlg);
    isiLembar(dlg, o);
  };
  BP.isiLembar = function (o) {
    var dlg = document.getElementById('dialog');
    if (!dialogTerbuka(dlg)) { BP.lembar(o); return; }
    isiLembar(dlg, o);
  };

  /* ================= Peristiwa global ================= */

  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-aksi]');
    if (!el) return;
    var fn = BP.aksi[el.getAttribute('data-aksi')];
    if (fn) { e.preventDefault(); tandaiSentuh(e); fn(el, e); }
  });
  // Semua tautan di dalam aplikasi lewat BP.ke supaya riwayat tersusun rapi (lihat bagian Navigasi).
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#/"]');
    if (!a || a.target || a.hasAttribute('download')) return;
    e.preventDefault();
    // Menu samping (layar lebar) berperan seperti tab utama.
    BP.ke(a.getAttribute('href'), { atas: !!a.closest('.samping') });
  });
  // Setelah pesan keluar muncul, sentuhan apa pun memasang lagi penjaga keluar.
  document.addEventListener('click', function () { pasangPenjaga(); }, true);
  document.addEventListener('submit', function (e) {
    var f = e.target.closest && e.target.closest('form[data-form]');
    if (!f) return;
    e.preventDefault();
    var fn = BP.form[f.getAttribute('data-form')];
    if (!fn || f.hasAttribute('data-terkirim')) return;
    // Fungsi formulir menghasilkan false bila isiannya belum benar. Selain itu isiannya sudah diproses, jadi
    // ketukan kedua yang menyusul cepat diabaikan supaya tidak tersimpan dua kali.
    if (fn(f, e) !== false) {
      f.setAttribute('data-terkirim', '');
      setTimeout(function () { f.removeAttribute('data-terkirim'); }, 1500);
    }
  });
  function bukaKunciForm() { document.querySelectorAll('form[data-terkirim]').forEach(function (f) { f.removeAttribute('data-terkirim'); }); }
  document.addEventListener('input', function (e) {
    var el = e.target, f = el.closest && el.closest('form[data-terkirim]');
    if (f) f.removeAttribute('data-terkirim');
    tandaiSentuh(e);
    if (el.matches && el.matches('input[data-uang]')) formatUang(el, !/^(insertText|insertComposition|delete|history)/.test(e.inputType || ''));
    if (el.id === 'nominal') BP.ukurNominal(el);
    var k = el.getAttribute && el.getAttribute('data-ubah');
    if (k && BP.saatKetik[k]) BP.saatKetik[k](el, e);
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    tandaiSentuh(e);
    if (el.matches && el.matches('.pilih-asli')) { BP.segarkanPilihDompet(el); BP.segarkanPilih(el); }
    var k = el.getAttribute && el.getAttribute('data-ganti');
    if (k && BP.saatGanti[k]) BP.saatGanti[k](el, e);
  });

  BP.aksi.kembali = function (el) { BP.kembali(el.getAttribute('href')); };
  BP.aksi['tutup-lembar'] = function () { BP.tutupLapisan(); };

  // Kartu pemilih dompet diketuk: buka lembar berisi kartu dompet.
  BP.aksi['pilih-dompet'] = function (el) {
    var sel = document.getElementById(el.getAttribute('data-untuk'));
    if (!sel || !sel.options.length) return;
    var label = document.getElementById(sel.id + '-label');
    BP.lembar({
      isi: '<div class="kepala-lembar"><h2 id="judulDialog">' + esc(el.getAttribute('data-judul') || (label ? label.textContent : 'Pilih') + ' dompet mana?') + '</h2>' +
        '<button type="button" class="tombol-ikon" data-aksi="tutup-lembar" aria-label="Tutup">' + ikon('tutup', 20) + '</button></div>' + ui.isiPilihDompet(sel),
      setelah: function (dlg) {
        dlg.classList.add('lembar-dompet');
        var kini = dlg.querySelector('[aria-pressed="true"]');
        if (kini) kini.scrollIntoView({ block: 'nearest' });
      }
    });
  };
  // Dompet dipilih: tandai dulu kartunya sebentar supaya pilihannya terlihat, lalu tutup lembar.
  BP.aksi['ambil-dompet'] = function (el) {
    var sel = document.getElementById(el.getAttribute('data-untuk')), nilai = el.getAttribute('data-nilai');
    document.querySelectorAll('#dialog .kartu-pilihan').forEach(function (k) { k.setAttribute('aria-pressed', String(k === el)); });
    if (sel && sel.value !== nilai) {
      sel.value = nilai;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    BP.tutupLembarSebentar();
  };
  // Dipanggil sesudah pilihannya ditandai: lembarnya tertutup sekejap kemudian.
  BP.tutupLembarSebentar = function () {
    var m = lapisan;
    setTimeout(function () { if (lapisan === m) BP.tutupLapisan(); }, kurangiGerak() ? 0 : 160);
  };
  // Pesan galat formulir memfokuskan isian aslinya yang tersembunyi. Teruskan ke tombol kartunya yang terlihat.
  document.addEventListener('focusin', function (e) {
    if (!e.target.matches || !e.target.matches('.pilih-asli')) return;
    var b = e.target.parentNode.querySelector('.pilih-tombol');
    if (b) b.focus();
  });

  /* ================= Gestur geser ================= */

  var terakhirGeser = 0;
  BP.baruSajaGeser = function () { return Date.now() - terakhirGeser < 400; };
  // o: { boleh(e), gerak(dx), batal(), jadi(arah) }  arah 1 = ke kanan (berikutnya), -1 = ke kiri (sebelumnya)
  BP.pasangGeser = function (el, o) {
    var x0 = 0, y0 = 0, t0 = 0, dx = 0, mode = null;
    el.addEventListener('touchstart', function (e) {
      mode = null;
      if (e.touches.length !== 1) return;
      if (o.boleh && !o.boleh(e)) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); dx = 0; mode = 'mungkin';
    }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      if (!mode || mode === 'batal') return;
      if (e.touches.length !== 1) { if (mode === 'geser' && o.batal) o.batal(); mode = 'batal'; return; }
      var ddx = e.touches[0].clientX - x0, ddy = e.touches[0].clientY - y0;
      if (mode === 'mungkin') {
        if (Math.abs(ddx) < 10 && Math.abs(ddy) < 10) return;
        if (Math.abs(ddx) > Math.abs(ddy) * 1.3) mode = 'geser';
        else { mode = 'batal'; return; }
      }
      if (e.cancelable) e.preventDefault();
      dx = ddx;
      if (o.gerak) o.gerak(dx);
    }, { passive: false });
    el.addEventListener('touchend', function () {
      if (mode !== 'geser') { mode = null; return; }
      mode = null;
      terakhirGeser = Date.now();
      var v = Math.abs(dx) / Math.max(1, Date.now() - t0);
      var ambang = Math.min(90, el.clientWidth * 0.22);
      if (Math.abs(dx) > ambang || (Math.abs(dx) > 35 && v > 0.45)) o.jadi(dx < 0 ? 1 : -1);
      else if (o.batal) o.batal();
    });
    el.addEventListener('touchcancel', function () {
      if (mode === 'geser' && o.batal) o.batal();
      mode = null;
    });
  };

  function gulirDatar(el) {
    for (var n = el; n && n !== document.body; n = n.parentElement) {
      if (n.scrollWidth > n.clientWidth + 2) {
        var ox = window.getComputedStyle(n).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
    }
    return false;
  }

  function pasangGeserTab() {
    if (!utama) return;
    function kembalikan() {
      utama.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1), opacity .22s ease';
      utama.style.transform = '';
      utama.style.opacity = '';
      setTimeout(function () { utama.style.transition = ''; }, 240);
    }
    BP.pasangGeser(utama, {
      boleh: function (e) {
        if (window.innerWidth >= 960 || document.querySelector('dialog[open]')) return false;
        var r = parseHash();
        if (indeksTab(r.path, r.q) < 0) return false;
        var t = e.target;
        if (t.closest && t.closest('input, textarea, select, .karosel, .papan-angka, [data-tanpa-geser]')) return false;
        return !gulirDatar(t);
      },
      gerak: function (dx) {
        var r = parseHash(), i = indeksTab(r.path, r.q), j = i + (dx < 0 ? 1 : -1);
        var tepi = j < 0 || j >= URUTAN_TAB.length;
        utama.style.transition = 'none';
        utama.style.transform = 'translateX(' + (dx * (tepi ? 0.18 : 0.55)).toFixed(1) + 'px)';
        utama.style.opacity = tepi ? '' : String(1 - Math.min(Math.abs(dx) / 900, 0.2));
      },
      batal: kembalikan,
      jadi: function (arah) {
        var r = parseHash(), j = indeksTab(r.path, r.q) + arah;
        if (j < 0 || j >= URUTAN_TAB.length) { kembalikan(); return; }
        try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { /* abaikan */ }
        if (kurangiGerak()) { BP.ke('#/' + URUTAN_TAB[j]); return; }
        utama.style.transition = 'transform .15s ease-in, opacity .15s ease-in';
        utama.style.transform = 'translateX(' + (arah > 0 ? -28 : 28) + '%)';
        utama.style.opacity = '0';
        setTimeout(function () { BP.ke('#/' + URUTAN_TAB[j]); }, 140);
      }
    });
  }
  BP.aksi['ke-isi'] = function () { if (main) main.focus(); };

  /* ================= Mulai ================= */

  // Animasi logo saat aplikasi pertama kali dibuka (profil belum dibuat). Sekali per sesi, ketuk untuk melewati.
  var SIMBOL = [
    ['#FFFFFF', 'M318.34 89.27A178 178 0 1 0 380.76 382.96L327.88 329.15A110 110 0 1 1 305.35 124Z'],
    ['#CFF3E9', 'M395.3 366.81A178 178 0 0 0 432.04 229.69L388.62 236.18A110 110 0 0 1 339.51 322.43Z'],
    ['#7FD8C1', 'M427.53 208.43A178 178 0 0 0 382.96 131.24L358.65 155.13A110 110 0 0 1 388.16 219.35Z'],
    ['#F5B83D', 'M366.81 116.7A178 178 0 0 0 338.19 98.11L321.84 129.52A110 110 0 0 1 345.59 143.37Z']
  ];
  function tampilkanPembuka() {
    if (BP.data.profil.selesai || kurangiGerak()) return;
    try { if (sessionStorage.getItem('budgetplus.pembuka')) return; sessionStorage.setItem('budgetplus.pembuka', '1'); } catch (e) { /* tetap tampil */ }
    var el = document.createElement('div');
    el.className = 'pembuka';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<svg viewBox="0 0 512 512">' + SIMBOL.map(function (s) { return '<path fill="' + s[0] + '" d="' + s[1] + '"/>'; }).join('') + '</svg>' +
      '<div><strong>Budget<span>+</span></strong>Catat, olah, ingatkan.</div>';
    var tutup = function () {
      if (el.classList.contains('selesai')) return;
      el.classList.add('selesai');
      setTimeout(function () { el.remove(); }, 320);
    };
    el.addEventListener('click', tutup);
    document.body.appendChild(el);
    setTimeout(tutup, 1700);
  }

  BP.mulai = function () {
    document.querySelectorAll('[data-ikon]').forEach(function (el) { el.innerHTML = ikon(el.getAttribute('data-ikon'), 22); });
    main = document.getElementById('isi');
    bilah = document.getElementById('bilahAtas');
    utama = document.querySelector('.utama');
    var diEntriLembar = mulaiRiwayat();
    pasangGeserTab();
    // Ketuk area gelap di luar dialog atau lembar = tutup (sama dengan Batal). Tekanannya juga harus dimulai di luar,
    // jadi menyeret kursor untuk memilih teks sampai keluar kotak tidak menutupnya.
    var dlgUtama = document.getElementById('dialog'), tekanDiLuar = false;
    function diLuarKotak(e) {
      if (e.target !== dlgUtama) return !dlgUtama.contains(e.target);
      var r = dlgUtama.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    }
    document.addEventListener('pointerdown', function (e) { tekanDiLuar = dialogTerbuka(dlgUtama) && diLuarKotak(e); }, true);
    document.addEventListener('click', function (e) {
      if (!tekanDiLuar || !dialogTerbuka(dlgUtama) || !diLuarKotak(e)) return;
      tekanDiLuar = false;
      e.preventDefault();
      e.stopPropagation();
      tutupDialogDengan(dlgUtama, '');
    }, true);
    // Browser tanpa <dialog> tidak menutupnya sendiri saat Esc ditekan.
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('dialog-lama')) tutupDialogDengan(dlgUtama, '');
    });
    BP.data = muat();
    BP.terapkanTema();
    window.addEventListener('popstate', saatRiwayat);
    window.addEventListener('hashchange', saatRiwayat);
    // Data diubah di tab lain. key kosong: seluruh penyimpanan situs ini dihapus.
    window.addEventListener('storage', function (e) {
      if (e.key !== KUNCI && e.key !== null) return;
      BP.data = muat();
      BP.terapkanTema();
      if (!formDisentuh || !BP.data.profil.selesai) BP.renderUlang();
    });
    document.addEventListener('visibilitychange', periksaHari);
    window.addEventListener('pageshow', periksaHari);
    window.setInterval(periksaHari, 60000);
    if (diEntriLembar) tinggalkanEntriLembar();
    tampilkanPembuka();
    BP.render();
    // Pratinjau di Claude berjalan di bingkai terkunci: service worker tidak tersedia di sana.
    if (!window.BP_PRATINJAU && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      window.addEventListener('load', function () {
        try { navigator.serviceWorker.register('sw.js').catch(function () { /* tanpa mode luring */ }); } catch (e) { /* tanpa mode luring */ }
      });
    }
  };
})();
