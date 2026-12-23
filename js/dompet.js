/*
 * Budget+ · layar bagian F: Dompet & Tujuan
 * F-03 Daftar dompet, F-04 Tambah/Ubah dompet, F-05 Detail dompet, F-07 Pindah, F-09 Daftar tujuan,
 * F-10/F-11 Buat tujuan (kalkulator dua arah), F-12 Detail tujuan, F-13 s.d. F-23 Kelola dompet dan tujuan,
 * F-16 Dompet diarsipkan, dan Sesuaikan saldo.
 * Aturan hitung mengikuti Kartu Logika di Figma halaman "F · Dompet & Tujuan".
 *
 * Tombol kembali (panah di aplikasi dan tombol kembali HP) di bagian ini selalu menuju halaman asal.
 * Bila dibuka langsung lewat tautan, Beranda dipasang di bawahnya, jadi kembali menuju Beranda.
 * Alamat di "kembali" tiap halaman hanya cadangan bila riwayat tidak bisa dipakai.
 *   Daftar dompet, Daftar tujuan  -> halaman asal (Lainnya, Beranda, atau menu samping -> Beranda)
 *   Detail dompet                 -> halaman asal (Beranda, Daftar dompet, Ringkasan, Dana darurat)
 *   Tambah dompet                 -> halaman asal; sesudah disimpan juga kembali ke halaman asal
 *   Ubah dompet, Sesuaikan saldo  -> Detail dompet
 *   Pindah dari Beranda/Catat     -> Beranda (setingkat tab Catat)
 *   Pindah dari halaman lain      -> halaman asal (Detail dompet, Detail tujuan, Daftar dompet, Riwayat)
 *   Buat tujuan                   -> Daftar tujuan; sesudah disimpan diganti Detail tujuan, kembali dari sana ke daftar
 *   Ubah rencana tujuan           -> Detail tujuan
 *   Lembar menu dan konfirmasi    -> tombol kembali HP hanya menutup lembar, halaman tetap
 */
(function () {
  'use strict';

  var BP = window.BP, H = BP.H, PAR = BP.PAR, ikon = BP.ikon, ui = BP.ui, esc = BP.esc;
  var rp = H.formatRupiah;
  var hal = BP.halaman, aksi = BP.aksi, form = BP.form;
  var galat = BP.galat;
  var BARU = '__baru';
  var BATAS = 'Budget+ tidak memegang dana dan tidak terhubung ke bank atau e-wallet. Saldo diisi dan disesuaikan sendiri olehmu.';

  function d() { return BP.data; }
  function enc(x) { return encodeURIComponent(x); }
  function hrefDompet(id) { return '#/dompet/detail?id=' + enc(id); }
  function hrefTujuan(id) { return '#/tujuan/detail?id=' + enc(id); }
  function persenPos(kunci, bawaan) {
    var p = PAR.alokasi.pos.filter(function (x) { return x.kunci === kunci; })[0];
    return p ? p.persen : bawaan;
  }
  function teksNaik(k) { return String(k).replace('.', ',') + '%'; }
  function atrId(id) { return ' data-id="' + esc(id) + '"'; }
  function gayaWarna(w) { return '--dw:var(--dw-' + w + ');--dw-latar:var(--dw-' + w + '-latar)'; }
  function urutBaru() { return d().dompet.reduce(function (m, w) { return Math.max(m, w.urut); }, 0) + 1; }
  function fokusUlang(sel) {
    var t = document.querySelector(sel);
    if (t) { try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); } }
  }
  function barisInfo(label, nilaiHtml) {
    return '<div class="baris-info"><span class="redup">' + esc(label) + '</span><span class="tebal kanan">' + nilaiHtml + '</span></div>';
  }
  function kartuPilihan(nilai, judul, ket, terpilih, nama) {
    return '<label class="pilihan-kartu"><input type="radio" name="' + (nama || 'pilihan') + '" value="' + nilai + '"' + (terpilih ? ' checked' : '') + '>' +
      '<span class="teks"><strong>' + esc(judul) + '</strong><span class="kecil redup">' + esc(ket) + '</span></span></label>';
  }
  function ikonTujuan(g, ukuran) {
    var w = BP.cariDompet(g.dompetId);
    return w && !w.dihapus ? ui.ikonDompet(w, ukuran) : '<span class="ikon-dompet dw-abu" aria-hidden="true">' + ikon('bendera', ukuran || 20) + '</span>';
  }

  /* ================= Potongan tampilan dompet ================= */

  // Kartu dompet di Beranda (dan pratinjaunya di F-04). Di luar buku kas: garis putus-putus tanpa latar.
  ui.kartuDompet = function (w, saldo, opsi) {
    opsi = opsi || {};
    var tag = opsi.pratinjau ? 'div' : 'a';
    return '<' + tag + ' class="kartu-dompet dw-' + w.warna + (w.bukuKas ? '' : ' luar') + '"' + (opsi.pratinjau ? '' : ' href="' + hrefDompet(w.id) + '"') + '>' +
      ui.ikonDompet(w, 18) + '<span class="nama">' + esc(w.nama || 'Nama dompet') + '</span>' +
      '<strong class="angka' + (!opsi.sembunyi && rp(saldo || 0).length > 14 ? ' lebih-kecil' : '') + '">' + (opsi.sembunyi ? 'Rp•••••' : rp(saldo || 0)) + '</strong>' +
      '<span class="ket">' + (w.bukuKas ? 'Di buku kas' : 'Di luar buku kas') + '</span></' + tag + '>';
  };

  ui.barisDompet = function (w, saldo, ket) {
    return '<a class="baris-dompet' + (w.bukuKas ? '' : ' luar') + '" href="' + hrefDompet(w.id) + '">' + ui.ikonDompet(w) +
      '<span class="teks"><span class="nama">' + esc(w.nama) + '</span><span class="ket">' + esc(ket) + '</span></span>' +
      '<span class="sisi-kanan"><span class="nominal angka">' + rp(saldo || 0) + '</span>' + ikon('kanan', 18) + '</span></a>';
  };

  function ketDompet(w, bulan) {
    var pk = BP.pemakaianDompet(w.id);
    if (pk) return pk.label;
    var n = BP.jumlahCatatanBulan(w.id, bulan);
    return n ? n + ' transaksi bulan ini' : 'Belum ada transaksi bulan ini';
  }

  function barisSaldoAwal(w) {
    return '<div class="baris-trx"><span class="ikon-bulat netral">' + ikon('dompet', 20) + '</span>' +
      '<span class="teks"><span class="nama">Saldo awal dompet</span><span class="ket">Dibuat ' + H.formatTanggal(w.dibuat, 'sedang') + '</span></span>' +
      '<span class="nominal netral">' + rp(w.saldoAwal, true) + '</span></div>';
  }

  /* ================= F-03 · Daftar dompet ================= */

  hal.dompet = function () {
    var r = BP.ringkasDompet(), bIni = BP.bulanIni();
    var aktif = BP.dompetAktif(), arsip = BP.dompetAda().filter(function (w) { return w.arsip; });
    var bk = aktif.filter(function (w) { return w.bukuKas; }), luar = aktif.filter(function (w) { return !w.bukuKas; });
    function daftar(L) {
      return '<div class="kartu-daftar">' + L.map(function (w) { return ui.barisDompet(w, r.saldo[w.id], ketDompet(w, bIni)); }).join('') + '</div>';
    }
    var html = '<div class="tumpuk-16 sempit">' +
      '<section class="kartu ringkas-dompet tumpuk-8" aria-label="Ringkasan saldo">' +
        '<span class="label redup">Total semua dompet</span>' + ui.besar(rp(r.total)) +
        '<div class="kisi-2"><div class="tumpuk-4"><span class="kecil redup">Di buku kas</span><strong class="angka">' + rp(r.bukuKas) + '</strong></div>' +
        '<div class="tumpuk-4"><span class="kecil redup">Di luar buku kas</span><strong class="angka">' + rp(r.luar) + '</strong></div></div></section>' +
      '<section class="tumpuk-8"><div class="judul-bagian"><h2>Dihitung di buku kas</h2><span class="kecil redup">' + bk.length + ' dompet</span></div>' +
        (bk.length ? daftar(bk) : '<div class="kartu kecil redup">Belum ada dompet aktif di buku kas.</div>') + '</section>' +
      '<section class="tumpuk-8"><div class="judul-bagian"><h2>Di luar buku kas</h2><span class="kecil redup">' + luar.length + ' dompet</span></div>' +
        (luar.length ? daftar(luar) : '<div class="kartu kecil redup">Belum ada. Buat dompet di luar buku kas untuk tabungan tujuan, dana darurat, investasi, atau uang usaha.</div>') + '</section>' +
      ui.kotakInfo('Dompet di luar buku kas tetap tercatat dan ikut dihitung untuk zakat maal, tetapi tidak menambah saldo buku kas dan jatah robo budgeting.') +
      (arsip.length ? '<a class="tautan kecil" href="#/dompet/arsip" style="align-self:center">' + arsip.length + ' dompet diarsipkan</a>' : '') +
      '<div class="aksi-dua"><a class="tombol tombol-primer" href="#/dompet/tambah">' + ikon('tambah', 20) + 'Tambah dompet</a>' +
        '<a class="tombol tombol-garis" href="#/pindah">' + ikon('pindah', 20) + 'Pindah</a></div>' +
      '<p class="catatan-kaki">' + esc(BATAS) + '</p></div>';
    return { judul: 'Dompet', kembali: '#/lainnya', nav: 'lainnya m-dompet', html: html };
  };

  /* ================= F-05 · Detail dompet ================= */

  function barisSakelarBukuKas(w) {
    return '<div class="baris-menu"><span class="ikon-bulat">' + ikon('dompet', 20) + '</span>' +
      '<span class="teks"><label class="judul" for="sakelarBukuKas">Hitung di buku kas</label><span class="ket">Matikan bila dompet ini untuk tabungan, investasi, atau usaha.</span></span>' +
      '<label class="sakelar"><input type="checkbox" role="switch" id="sakelarBukuKas"' + (w.bukuKas ? ' checked' : '') + ' data-ganti="bukukas-dompet"' + atrId(w.id) + '><span></span></label></div>';
  }

  hal['dompet/detail'] = function (q) {
    var w = BP.cariDompet(q.id);
    if (!w || w.dihapus) return ui.tidakDitemukan('Dompet tidak ditemukan', 'Mungkin sudah dihapus.', '#/dompet', 'Ke daftar dompet', 'lainnya m-dompet');
    var saldo = BP.saldoDompet(), s = saldo[w.id], bIni = BP.bulanIni();
    var n = BP.jumlahCatatanBulan(w.id, bIni), pk = BP.pemakaianDompet(w.id);
    // Bulan ini belum ada catatan: yang tampil beberapa catatan terakhirnya, bukan kotak kosong.
    var akt = BP.aktivitas({ dompetId: w.id, bulan: bIni }), terakhir = akt.length ? [] : BP.aktivitas({ dompetId: w.id }).slice(0, 5);
    var html = '<div class="tumpuk-16 sempit">' +
      '<section class="kartu kepala-dompet tumpuk-16 dw-' + w.warna + (w.bukuKas ? '' : ' luar') + '">' +
        '<div class="baris">' + ui.ikonDompet(w, 22) + '<div class="isi-penuh tumpuk-4"><strong>' + esc(w.nama) + '</strong>' +
          '<span class="kecil redup">' + (n ? n + ' transaksi bulan ini' : 'Belum ada transaksi bulan ini') + ' · ' + (w.bukuKas ? 'Di buku kas' : 'Di luar buku kas') + '</span></div>' +
          (w.arsip ? ui.pil('Diarsipkan', 'netral') : '') + '</div>' +
        '<div class="tumpuk-4"><span class="label redup">Saldo</span>' + ui.besar(rp(s)) + '</div></section>';
    if (w.arsip) {
      html += '<div class="kotak-info">' + ikon('arsip', 20) + '<div class="tumpuk-8"><span>Diarsipkan ' + H.formatTanggal(w.arsip, 'sedang') + '. Tidak tampil di Beranda dan pilihan Catat, tetapi saldonya tetap dihitung di total.</span>' +
        '<button type="button" class="tombol tombol-kecil tombol-garis" data-aksi="pulihkan-dompet"' + atrId(w.id) + ' style="align-self:flex-start">Pulihkan dompet</button></div></div>';
    }
    html += '<div class="kartu-daftar">' + barisSakelarBukuKas(w) +
      (pk ? ui.barisMenu({ href: pk.href, ikon: pk.jenis === 'tujuan' ? 'bendera' : pk.jenis === 'pensiun' ? 'celengan' : 'perisai', judul: pk.label, ket: 'Saldo dompet ini menjadi progresnya' }) : '') + '</div>';
    if (!w.arsip) {
      html += '<nav class="aksi-tiga" aria-label="Aksi dompet">' +
        '<a class="tombol tombol-lembut" href="#/catat?dompet=' + enc(w.id) + '">' + ikon('catat', 20) + 'Catat</a>' +
        '<a class="tombol tombol-lembut" href="#/pindah?dari=' + enc(w.id) + '">' + ikon('pindah', 20) + 'Pindah</a>' +
        '<a class="tombol tombol-lembut" href="#/dompet/sesuaikan?id=' + enc(w.id) + '">' + ikon('pensil', 20) + 'Sesuaikan saldo</a></nav>';
    }
    var baris = akt.concat(terakhir).slice(0, 20).map(function (x) { return ui.barisAktivitas(x, { dompetId: w.id }); }).join('') +
      (w.saldoAwal && w.dibuat.slice(0, 7) === bIni ? barisSaldoAwal(w) : '');
    html += '<section class="tumpuk-8"><div class="judul-bagian"><h2>' + (terakhir.length ? 'Catatan terakhir' : 'Riwayat ' + H.namaBulanSaja(bIni)) + '</h2>' +
        '<a class="tautan kecil" href="#/ringkasan?dompet=' + enc(w.id) + '">Ringkasan dompet ini</a></div>' +
      (baris ? '<div class="kartu-daftar">' + baris + '</div>' : '<div class="kartu">' + ui.kosong('dokumen', 'Belum ada catatan bulan ini', 'Transaksi dan pindah yang memakai dompet ini akan tampil di sini.') + '</div>') +
      '<a class="tautan kecil" href="#/riwayat?dompet=' + enc(w.id) + '" style="align-self:center">Lihat semua riwayat dompet ini</a></section>' +
      ui.kotakInfo('Saldo beda dengan rekening aslinya? Pakai Sesuaikan saldo. Selisihnya dicatat sebagai penyesuaian, bukan pemasukan atau pengeluaran.') + '</div>';
    return {
      judul: w.nama, kembali: '#/dompet', nav: 'lainnya m-dompet', html: html,
      aksiAtas: '<button type="button" class="tombol-ikon" data-aksi="kelola-dompet"' + atrId(w.id) + ' aria-haspopup="dialog" aria-label="Kelola dompet ' + esc(w.nama) + '">' + ikon('titikTiga', 22) + '</button>'
    };
  };

  BP.saatGanti['bukukas-dompet'] = function (el) {
    var w = BP.cariDompet(el.getAttribute('data-id'));
    if (!w || w.dihapus) return;
    if (!el.checked && !w.arsip && BP.dompetAktif().filter(function (x) { return x.bukuKas && x.id !== w.id; }).length === 0) {
      el.checked = true;
      BP.toast('Minimal satu dompet aktif harus dihitung di buku kas.');
      return;
    }
    w.bukuKas = !!el.checked;
    BP.simpan();
    BP.toast(w.bukuKas ? w.nama + ' kini dihitung di buku kas' : w.nama + ' kini di luar buku kas');
    BP.renderUlang();
    fokusUlang('#sakelarBukuKas');
  };

  /* ================= F-13 s.d. F-17 · Kelola dompet ================= */

  function satuSatunyaBukuKas(w) {
    return w.bukuKas && !w.arsip && BP.dompetAktif().filter(function (x) { return x.bukuKas && x.id !== w.id; }).length === 0;
  }
  function lembarTerkunci(w, judul) {
    BP.isiLembar({
      judul: judul,
      isi: '<p class="redup">' + esc(w.nama) + ' adalah satu-satunya dompet aktif di buku kas. Tambah atau pulihkan dompet buku kas lain dulu, supaya Catat tetap punya dompet bawaan.</p>' +
        '<button type="button" class="tombol tombol-primer tombol-penuh" data-aksi="tutup-lembar">Mengerti</button>'
    });
  }

  aksi['kelola-dompet'] = function (el) {
    var w = BP.cariDompet(el.getAttribute('data-id'));
    if (!w || w.dihapus) return;
    var a = atrId(w.id);
    BP.lembar({
      judul: w.nama,
      isi: '<div class="menu-lembar">' +
        ui.barisMenu({ aksi: 'ubah-dompet', ikon: 'pensil', judul: 'Ubah dompet', ket: 'Nama, ikon, warna, dan sakelar buku kas', atribut: a }) +
        (w.arsip ? ui.barisMenu({ aksi: 'pulihkan-dompet', ikon: 'arsip', judul: 'Pulihkan dompet', ket: 'Tampil lagi di Beranda dan pilihan Catat', atribut: a })
          : ui.barisMenu({ aksi: 'minta-arsip-dompet', ikon: 'arsip', judul: 'Arsipkan dompet', ket: 'Sembunyikan dari Beranda dan Catat. Riwayat tetap ada.', atribut: a })) +
        ui.barisMenu({ aksi: 'minta-hapus-dompet', ikon: 'sampah', warna: 'merah', judul: 'Hapus dompet', ket: 'Hanya bila saldonya Rp0. Tidak bisa dipulihkan.', atribut: a }) +
        '</div><button type="button" class="tombol tombol-garis tombol-penuh" data-aksi="tutup-lembar">Batal</button>'
    });
  };

  aksi['ubah-dompet'] = function (el) { BP.ke('#/dompet/ubah?id=' + enc(el.getAttribute('data-id'))); };
  aksi['sesuaikan-dompet'] = function (el) { BP.ke('#/dompet/sesuaikan?id=' + enc(el.getAttribute('data-id'))); };
  aksi['pindahkan-saldo'] = function (el) {
    var w = BP.cariDompet(el.getAttribute('data-id'));
    if (!w) return;
    var s = BP.saldoDompet()[w.id];
    BP.ke('#/pindah?dari=' + enc(w.id) + (s > 0 ? '&nominal=' + s : ''));
  };

  // F-14 · Arsipkan dompet
  aksi['minta-arsip-dompet'] = function (el) {
    var w = BP.cariDompet(el.getAttribute('data-id'));
    if (!w || w.dihapus || w.arsip) return;
    if (satuSatunyaBukuKas(w)) { lembarTerkunci(w, w.nama + ' belum bisa diarsipkan'); return; }
    var s = BP.saldoDompet()[w.id], pk = BP.pemakaianDompet(w.id), a = atrId(w.id);
    var henti = BP.tujuanAktif().filter(function (g) { return g.otomatis && (g.dariDompetId === w.id || g.dompetId === w.id); }).map(function (g) { return g.nama; });
    BP.isiLembar({
      judul: 'Arsipkan ' + w.nama + '?',
      isi: '<p class="redup">Dompet ini disembunyikan dari Beranda dan pilihan Catat. Riwayatnya tetap ada di Ringkasan, dan kamu bisa memulihkannya kapan saja.</p>' +
        (s !== 0 ? ui.kotakInfo('Saldonya masih ' + rp(s) + ' dan tetap dihitung di total. Kalau uangnya sudah tidak di rekening ini, pindahkan dulu ke dompet lain.', 'emas', 'peringatan') : '') +
        (pk ? ui.kotakInfo(esc(pk.label) + '. Progresnya tetap membaca saldo dompet ini.') : '') +
        (henti.length ? ui.kotakInfo('Setoran otomatis ' + esc(henti.join(', ')) + ' berhenti selama dompet ini diarsipkan.', 'emas', 'ulang') : '') +
        '<div class="tumpuk-8"><button type="button" class="tombol tombol-primer tombol-penuh" data-aksi="arsipkan-dompet"' + a + '>Arsipkan</button>' +
        (s > 0 ? '<button type="button" class="tombol tombol-garis tombol-penuh" data-aksi="pindahkan-saldo"' + a + '>Pindahkan saldo dulu</button>' : '') +
        '<button type="button" class="tombol tombol-garis tombol-penuh" data-aksi="tutup-lembar">Batal</button></div>'
    });
  };

  aksi['arsipkan-dompet'] = function (el) {
    var w = BP.cariDompet(el.getAttribute('data-id'));
    if (!w || w.dihapus || w.arsip || satuSatunyaBukuKas(w)) { BP.tutupLapisan(); return; }
    w.arsip = BP.hariIni();
    if (d().pengaturan.dompetTerakhir === w.id) d().pengaturan.dompetTerakhir = null;
    BP.simpan();
    var diDetail = BP.parseHash().path === 'dompet/detail';
    BP.tutupLapisan(function () {
      BP.toast(w.nama + ' diarsipkan. Pulihkan kapan saja dari daftar dompet.', 'arsip');
      if (diDetail) BP.kembali('#/dompet'); else BP.renderUlang();
    });
  };

  aksi['pulihkan-dompet'] = function (el) {
    var w = BP.cariDompet(el.getAttribute('data-id'));
    if (!w || w.dihapus) return;
    w.arsip = null;
    BP.simpan();
    BP.tutupLapisan(function () { BP.toast(w.nama + ' dipulihkan'); BP.renderUlang(); });
  };

  // F-15 (belum bisa dihapus) dan F-17 (konfirmasi hapus)
  aksi['minta-hapus-dompet'] = function (el) {
    var w = BP.cariDompet(el.getAttribute('data-id'));
    if (!w || w.dihapus) return;
    if (satuSatunyaBukuKas(w)) { lembarTerkunci(w, w.nama + ' belum bisa dihapus'); return; }
    var s = BP.saldoDompet()[w.id], a = atrId(w.id);
    if (s !== 0) {
      BP.isiLembar({
        judul: w.nama + ' belum bisa dihapus',
        isi: '<p class="redup">' + (s > 0 ? 'Saldonya masih ' + rp(s) + '. Pindahkan dulu ke dompet lain supaya total uangmu tidak berubah. Setelah saldonya Rp0, dompet ini bisa dihapus.'
            : 'Saldonya tercatat ' + rp(s) + '. Sesuaikan saldonya dulu sampai Rp0, setelah itu dompet ini bisa dihapus.') + '</p>' +
          '<div class="tumpuk-8">' +
          (s > 0 ? '<button type="button" class="tombol tombol-primer tombol-penuh" data-aksi="pindahkan-saldo"' + a + '>Pindahkan saldo</button>'
            : '<button type="button" class="tombol tombol-primer tombol-penuh" data-aksi="sesuaikan-dompet"' + a + '>Sesuaikan saldo</button>') +
          (w.arsip ? '' : '<button type="button" class="tombol tombol-garis tombol-penuh" data-aksi="arsipkan-dompet"' + a + '>Arsipkan saja</button>') +
          '<button type="button" class="tombol tombol-garis tombol-penuh" data-aksi="tutup-lembar">Batal</button></div>'
      });
      return;
    }
    var n = d().transaksi.filter(function (t) { return t.dompetId === w.id; }).length +
      d().pindah.filter(function (p) { return p.dari === w.id || p.ke === w.id; }).length;
    BP.isiLembar({
      judul: 'Hapus ' + w.nama + '?',
      isi: '<p class="redup">Dompet ini dihapus permanen dan tidak bisa dipulihkan.' +
          (n ? ' ' + n + ' transaksi lamanya tetap ada di Ringkasan dengan tanda “Dompet dihapus”, jadi laporan bulan lalu tidak berubah.' : '') + '</p>' +
        '<div class="aksi-dua"><button type="button" class="tombol tombol-garis" data-aksi="tutup-lembar" data-fokus>Batal</button>' +
        '<button type="button" class="tombol tombol-bahaya-isi" data-aksi="hapus-dompet"' + a + '>Hapus</button></div>'
    });
  };

  aksi['hapus-dompet'] = function (el) {
    var w = BP.cariDompet(el.getAttribute('data-id'));
    if (!w || w.dihapus || BP.saldoDompet()[w.id] !== 0 || satuSatunyaBukuKas(w)) { BP.tutupLapisan(); return; }
    var dt = d();
    w.dihapus = BP.hariIni();
    if (dt.danaDarurat.dompetId === w.id) { dt.danaDarurat.dompetId = null; BP.serapSetoranDD(w.id); }
    if (dt.pensiun.dompetId === w.id) dt.pensiun.dompetId = null;
    if (dt.pengaturan.dompetTerakhir === w.id) dt.pengaturan.dompetTerakhir = null;
    var bawaan = BP.idDompetBawaan();
    dt.jadwal.forEach(function (j) { if (j.dompetId === w.id) j.dompetId = bawaan; });
    dt.tujuan.forEach(function (g) {
      if (g.dompetId === w.id) g.dompetId = null;
      if (g.dariDompetId === w.id) { g.dariDompetId = null; g.otomatis = false; }
    });
    BP.simpan();
    var diDetail = BP.parseHash().path === 'dompet/detail';
    BP.tutupLapisan(function () {
      BP.toast(w.nama + ' dihapus', 'sampah');
      if (diDetail) BP.kembali('#/dompet'); else BP.renderUlang();
    });
  };

  /* ================= F-16 · Dompet diarsipkan ================= */

  hal['dompet/arsip'] = function () {
    var L = BP.dompetAda().filter(function (w) { return w.arsip; }), saldo = BP.saldoDompet(), kini = BP.hariIni();
    var html = '<div class="tumpuk-16 sempit">' +
      ui.kotakInfo('Dompet yang diarsipkan tidak tampil di Beranda dan pilihan Catat. Riwayatnya tetap ada di Ringkasan, dan saldonya tetap dihitung di total.', '', 'arsip');
    if (!L.length) {
      html += ui.kosong('arsip', 'Tidak ada dompet diarsipkan', 'Dompet yang kamu arsipkan akan muncul di sini.', '<a class="tombol tombol-garis" href="#/dompet">Ke daftar dompet</a>');
    } else {
      html += '<div class="kartu-daftar">' + L.map(function (w) {
        var s = saldo[w.id], a = atrId(w.id);
        return '<div class="baris-arsip">' +
          '<a class="baris-dompet" href="' + hrefDompet(w.id) + '">' + ui.ikonDompet(w) +
            '<span class="teks"><span class="nama">' + esc(w.nama) + '</span><span class="ket">Diarsipkan ' + (w.arsip === kini ? 'hari ini' : H.formatTanggal(w.arsip, 'sedang')) + '</span>' +
            (s !== 0 ? '<span class="ket">Saldo tetap dihitung di total sampai dipindahkan.</span>' : '') + '</span>' +
            '<span class="nominal angka">' + rp(s) + '</span></a>' +
          '<div class="baris aksi-arsip"><button type="button" class="tombol tombol-kecil tombol-lembut" data-aksi="pulihkan-dompet"' + a + '>Pulihkan</button>' +
            (s === 0 ? '<button type="button" class="tombol tombol-kecil tombol-bahaya" data-aksi="minta-hapus-dompet"' + a + '>Hapus</button>' : '') + '</div></div>';
      }).join('') + '</div>';
    }
    return { judul: 'Dompet diarsipkan', kembali: '#/dompet', nav: 'lainnya m-dompet', html: html + '</div>' };
  };

  /* ================= F-04 · Tambah dan ubah dompet ================= */

  function halamanFormDompet(w, q) {
    var baru = !w, dt = d();
    var preset = baru && q.pakai === 'dana-darurat' ? { nama: 'Dana darurat', ikon: 'celengan', warna: 'oranye', bukuKas: false }
      : baru && q.pakai === 'pensiun' ? { nama: 'Dana pensiun', ikon: 'grafik', warna: 'biru', bukuKas: false } : null;
    var o = w || preset || { nama: '', ikon: 'dompet', warna: 'hijau', bukuKas: true };
    var pakaiKini = '';
    if (w) {
      var pk = BP.pemakaianDompet(w.id);
      pakaiKini = !pk ? '' : pk.jenis === 'tujuan' ? 'tujuan:' + pk.tujuan.id : pk.jenis;
    } else if (preset) pakaiKini = q.pakai;
    // Dana darurat lama (sebelum ada dompet) dipakai sebagai saldo awal dompet dana darurat yang baru.
    var saldoAwal = preset && q.pakai === 'dana-darurat' && !dt.danaDarurat.dompetId ? Math.max(0, H.totalDanaDarurat(dt.danaDarurat.setoran)) : 0;
    var saldoKini = w ? BP.saldoDompet()[w.id] : saldoAwal;

    var kisiIkon = BP.IKON_DOMPET.map(function (x) {
      return '<label class="pilih-ikon" title="' + esc(x[1]) + '"><input type="radio" name="ikon" value="' + x[0] + '"' + (x[0] === o.ikon ? ' checked' : '') + ' data-ganti="pratinjau-dompet">' +
        '<span>' + ikon(x[0], 22) + '</span><span class="sr">' + esc(x[1]) + '</span></label>';
    }).join('');
    var kisiWarna = BP.WARNA_DOMPET.map(function (x) {
      return '<label class="pilih-warna" title="' + esc(x[1]) + '"><input type="radio" name="warna" value="' + x[0] + '"' + (x[0] === o.warna ? ' checked' : '') + ' data-ganti="pratinjau-dompet">' +
        '<span class="dw-' + x[0] + '"></span><span class="sr">' + esc(x[1]) + '</span></label>';
    }).join('');

    function ketGanti(idLama, bawaan) {
      return idLama && (!w || idLama !== w.id) ? 'Saat ini memakai ' + BP.namaDompet(idLama) + '. Pilih ini untuk menggantinya.' : bawaan;
    }
    var opsiPakai = [['', 'Tidak ada', 'Saldo hanya dicatat di dompet ini.']];
    opsiPakai.push(['dana-darurat', 'Dana darurat', ketGanti(dt.danaDarurat.dompetId, 'Saldo jadi progres dana darurat.')]);
    opsiPakai.push(['pensiun', 'Pensiun', ketGanti(dt.pensiun.dompetId, 'Saldo jadi progres dana pensiun.')]);
    BP.tujuanAktif().forEach(function (g) {
      opsiPakai.push(['tujuan:' + g.id, 'Tujuan: ' + g.nama, ketGanti(g.dompetId, 'Saldo jadi progres tujuan ini.')]);
    });

    var html = '<form class="tumpuk-16 sempit form-dompet" data-form="dompet" novalidate style="' + gayaWarna(o.warna) + '">' +
      (w ? '<input type="hidden" name="idDompet" value="' + esc(w.id) + '">' : '') +
      '<label class="kolom"><span>Nama dompet</span><input class="isian" name="nama" maxlength="30" autocomplete="off" placeholder="Contoh: Tunai, BRImo, wondr, DANA" value="' + esc(o.nama) + '" data-ubah="pratinjau-dompet"></label>' +
      '<fieldset class="tumpuk-8"><legend class="label-kolom">Ikon</legend><div class="kisi-ikon">' + kisiIkon + '</div></fieldset>' +
      '<fieldset class="tumpuk-8"><legend class="label-kolom">Warna</legend><div class="kisi-warna">' + kisiWarna + '</div>' +
        '<p class="bantuan">Ikon dan warna hanya penanda. Bisa diubah kapan saja.</p></fieldset>' +
      (baru ? ui.isianUang({ label: 'Saldo saat ini', nama: 'saldo', nilai: saldoAwal, ketik: 'pratinjau-dompet', bantuan: 'Samakan dengan saldo di rekening atau aplikasimu. Budget+ tidak terhubung ke bank atau e-wallet.' })
        : ui.kotakInfo('Saldo tidak diubah di sini. Pakai Sesuaikan saldo di detail dompet supaya selisihnya tercatat sebagai penyesuaian.')) +
      '<div class="kartu baris"><div class="isi-penuh tumpuk-4"><label class="tebal" for="bukuKas">Hitung di buku kas</label>' +
        '<span class="kecil redup">Saldo ikut total Beranda, Ringkasan, dan jatah robo budgeting.</span></div>' +
        '<label class="sakelar"><input type="checkbox" role="switch" id="bukuKas" name="bukuKas"' + (o.bukuKas ? ' checked' : '') + ' data-ganti="pratinjau-dompet"><span></span></label></div>' +
      '<section class="tumpuk-8"><h2 class="judul-kecil">Tampil di Beranda seperti ini</h2>' +
        '<div class="pratinjau-dompet" id="pratinjauDompet">' + ui.kartuDompet(o, saldoKini, { pratinjau: true }) + '</div>' +
        '<p class="bantuan">Garis putus-putus berarti saldonya tidak dihitung di buku kas. Cocok untuk tabungan tujuan, investasi, atau uang usaha.</p></section>' +
      '<fieldset class="tumpuk-8"><legend class="label-kolom">Dipakai untuk (opsional)</legend>' +
        opsiPakai.map(function (p) { return kartuPilihan(esc(p[0]), p[1], p[2], p[0] === pakaiKini, 'pakai'); }).join('') +
        '<p class="bantuan">Saldo dompet ini menjadi progres yang dipilih, jadi kamu tidak perlu mencatat setoran dua kali. Dompet tabungan sebaiknya di luar buku kas.</p></fieldset>' +
      '<p class="galat" role="alert"></p>' +
      '<button class="tombol tombol-primer tombol-penuh" type="submit">' + (baru ? 'Simpan dompet' : 'Simpan perubahan') + '</button>' +
      '<p class="catatan-kaki">' + esc(BATAS) + '</p></form>';
    return {
      judul: baru ? 'Tambah dompet' : 'Ubah dompet', kembali: w ? hrefDompet(w.id) : '#/dompet', nav: 'lainnya m-dompet', html: html,
      setelah: function (main) {
        var f = main.querySelector('form[data-form="dompet"]');
        if (f && baru && !preset && window.matchMedia && !window.matchMedia('(pointer: coarse)').matches) f.elements.nama.focus();
      }
    };
  }

  hal['dompet/tambah'] = function (q) { return halamanFormDompet(null, q); };
  hal['dompet/ubah'] = function (q) {
    var w = BP.cariDompet(q.id);
    if (!w || w.dihapus) return ui.tidakDitemukan('Dompet tidak ditemukan', 'Mungkin sudah dihapus.', '#/dompet', 'Ke daftar dompet', 'lainnya m-dompet');
    return halamanFormDompet(w, q);
  };

  function perbaruiPratinjau(f) {
    if (!f) return;
    var warna = BP.nilaiRadio(f, 'warna') || 'hijau';
    var o = { nama: f.elements.nama.value.trim() || 'Nama dompet', ikon: BP.nilaiRadio(f, 'ikon') || 'dompet', warna: warna, bukuKas: f.elements.bukuKas.checked };
    var saldo = f.elements.saldo ? BP.nilaiUang(f.elements.saldo) : (BP.saldoDompet()[f.elements.idDompet.value] || 0);
    f.setAttribute('style', gayaWarna(warna));
    var el = f.querySelector('#pratinjauDompet');
    if (el) el.innerHTML = ui.kartuDompet(o, saldo, { pratinjau: true });
  }
  BP.saatGanti['pratinjau-dompet'] = function (el) { perbaruiPratinjau(el.form); };
  BP.saatKetik['pratinjau-dompet'] = function (el) { perbaruiPratinjau(el.form); };

  function terapkanPakai(idW, pakai) {
    var dt = d();
    if (dt.danaDarurat.dompetId === idW && pakai !== 'dana-darurat') dt.danaDarurat.dompetId = null;
    if (dt.pensiun.dompetId === idW && pakai !== 'pensiun') dt.pensiun.dompetId = null;
    dt.tujuan.forEach(function (g) { if (g.status === 'berjalan' && g.dompetId === idW && pakai !== 'tujuan:' + g.id) g.dompetId = null; });
    if (pakai === 'dana-darurat') dt.danaDarurat.dompetId = idW;
    else if (pakai === 'pensiun') dt.pensiun.dompetId = idW;
    else if (pakai.indexOf('tujuan:') === 0) {
      var g = BP.cariTujuan(pakai.slice(7));
      if (g) {
        g.dompetId = idW;
        if (g.dariDompetId === idW) g.dariDompetId = null;
      }
    }
  }

  form.dompet = function (f) {
    galat(f, '');
    var id = f.elements.idDompet ? f.elements.idDompet.value : '';
    var w = id ? BP.cariDompet(id) : null;
    if (id && (!w || w.dihapus)) { BP.toast('Dompet tidak ditemukan.'); BP.ganti('#/dompet'); return; }
    var nama = f.elements.nama.value.trim().slice(0, 30);
    if (!nama) return galat(f, 'Isi nama dompet.', f.elements.nama);
    var kembar = BP.dompetAda().some(function (x) { return x.id !== id && x.nama.toLowerCase() === nama.toLowerCase(); });
    if (kembar) return galat(f, 'Sudah ada dompet bernama ' + nama + '. Pakai nama lain supaya mudah dibedakan.', f.elements.nama);
    var bukuKas = !!f.elements.bukuKas.checked;
    if (w && !bukuKas && w.bukuKas && satuSatunyaBukuKas(w)) return galat(f, 'Minimal satu dompet aktif harus dihitung di buku kas. Tambah dompet buku kas lain dulu.', f.elements.bukuKas);
    var pakai = BP.nilaiRadio(f, 'pakai') || '', gPakai = pakai.indexOf('tujuan:') === 0 ? BP.cariTujuan(pakai.slice(7)) : null;
    if (w && gPakai && gPakai.otomatis && gPakai.dariDompetId === w.id) {
      return galat(f, 'Setoran otomatis ' + gPakai.nama + ' diambil dari dompet ini, jadi tidak bisa sekaligus menjadi tempat menyimpannya. Ganti asal setorannya dulu lewat Ubah rencana.', f.querySelector('input[name="pakai"]:checked'));
    }
    if (!w) {
      w = { id: BP.uid(), saldoAwal: BP.nilaiUang(f.elements.saldo), dibuat: BP.hariIni(), arsip: null, dihapus: null, urut: urutBaru() };
      d().dompet.push(w);
    }
    w.nama = nama;
    w.ikon = BP.nilaiRadio(f, 'ikon') || 'dompet';
    w.warna = BP.nilaiRadio(f, 'warna') || 'hijau';
    w.bukuKas = bukuKas;
    terapkanPakai(w.id, pakai);
    if (!id && pakai === 'dana-darurat') BP.serapSetoranDD(w.id);
    BP.simpan();
    BP.toast(id ? 'Perubahan dompet tersimpan' : 'Dompet ' + nama + ' ditambahkan', 'centang');
    BP.kembali(id ? hrefDompet(id) : '#/dompet');
  };

  /* ================= Sesuaikan saldo ================= */

  var KETIK_SALDO = 'Ketik saldo yang sebenarnya.';
  function teksSelisih(selisih) {
    return selisih === 0 ? 'Sama dengan saldo yang tercatat.' : 'Selisih ' + rp(selisih, true) + ' dicatat sebagai penyesuaian.';
  }

  hal['dompet/sesuaikan'] = function (q) {
    var w = BP.cariDompet(q.id);
    if (!w || w.dihapus) return ui.tidakDitemukan('Dompet tidak ditemukan', 'Mungkin sudah dihapus.', '#/dompet', 'Ke daftar dompet', 'lainnya m-dompet');
    var s = BP.saldoDompet()[w.id];
    var html = '<form class="tumpuk-16 sempit" data-form="sesuaikan" novalidate><input type="hidden" name="idDompet" value="' + esc(w.id) + '">' +
      '<div class="kartu baris">' + ui.ikonDompet(w) + '<div class="isi-penuh tumpuk-4"><strong>' + esc(w.nama) + '</strong>' +
        '<span class="kecil redup">Saldo tercatat <span class="angka tebal">' + rp(s) + '</span></span></div></div>' +
      ui.isianUang({ label: 'Saldo sebenarnya', nama: 'saldo', nilai: Math.max(0, s), tampilNol: s < 0, ketik: 'sesuaikan', bantuan: 'Lihat saldo di rekening, aplikasi, atau dompet fisikmu, lalu ketik di sini.' }) +
      '<p class="kecil" id="selisihSesuai" data-saldo="' + s + '" aria-live="polite">' + esc(s === 0 ? KETIK_SALDO : teksSelisih(Math.max(0, s) - s)) + '</p>' +
      '<div class="kisi-2">' + ui.isianTanggal({ label: 'Tanggal', nama: 'tanggal', nilai: BP.hariIni() }) +
        '<label class="kolom"><span>Catatan (opsional)</span><input class="isian" name="catatan" maxlength="120" placeholder="Contoh: biaya admin"></label></div>' +
      ui.kotakInfo('Penyesuaian bukan pemasukan atau pengeluaran, jadi Ringkasan dan robo budgeting tidak berubah.') +
      '<p class="galat" role="alert"></p><button class="tombol tombol-primer tombol-penuh" type="submit">Simpan penyesuaian</button></form>';
    return { judul: 'Sesuaikan saldo', kembali: hrefDompet(w.id), nav: 'lainnya m-dompet', html: html };
  };

  BP.saatKetik.sesuaikan = function (el) {
    var p = document.getElementById('selisihSesuai');
    if (!p) return;
    var lama = Number(p.getAttribute('data-saldo')) || 0;
    p.textContent = el.value.trim() === '' ? KETIK_SALDO : teksSelisih(BP.nilaiUang(el) - lama);
  };

  form.sesuaikan = function (f) {
    galat(f, '');
    var w = BP.cariDompet(f.elements.idDompet.value);
    if (!w || w.dihapus) { BP.toast('Dompet tidak ditemukan.'); BP.ganti('#/dompet'); return; }
    if (f.elements.saldo.value.trim() === '') return galat(f, 'Isi saldo sebenarnya.', f.elements.saldo);
    var baru = BP.nilaiUang(f.elements.saldo), tanggal = f.elements.tanggal.value;
    if (!H.validISO(tanggal)) return galat(f, 'Pilih tanggal yang valid.', f.elements.tanggal);
    var selisih = baru - BP.saldoDompet()[w.id];
    if (selisih === 0) { BP.toast('Saldo sudah sama, tidak ada yang dicatat.'); BP.kembali(hrefDompet(w.id)); return; }
    d().penyesuaian.push({ id: BP.uid(), dompetId: w.id, selisih: selisih, tanggal: tanggal, catatan: f.elements.catatan.value.trim().slice(0, 120), dibuat: Date.now() });
    BP.simpan();
    BP.toast('Saldo ' + w.nama + ' disesuaikan menjadi ' + rp(baru), 'centang');
    BP.kembali(hrefDompet(w.id));
  };

  aksi['lembar-penyesuaian'] = function (el) {
    var id = el.getAttribute('data-id');
    var x = d().penyesuaian.filter(function (p) { return p.id === id; })[0];
    if (!x) return;
    BP.lembar({
      judul: 'Penyesuaian saldo',
      isi: '<div class="kartu-daftar">' + barisInfo('Dompet', esc(BP.namaDompet(x.dompetId))) + barisInfo('Selisih', rp(x.selisih, true)) +
          barisInfo('Tanggal', H.formatTanggal(x.tanggal, 'sedang')) + (x.catatan ? barisInfo('Catatan', esc(x.catatan)) : '') + '</div>' +
        '<p class="kecil redup">Menghapus penyesuaian ini mengembalikan saldo dompet seperti sebelum disesuaikan.</p>' +
        '<div class="aksi-dua"><button type="button" class="tombol tombol-garis" data-aksi="tutup-lembar" data-fokus>Tutup</button>' +
        '<button type="button" class="tombol tombol-bahaya" data-aksi="hapus-penyesuaian"' + atrId(x.id) + '>Hapus</button></div>'
    });
  };

  aksi['hapus-penyesuaian'] = function (el) {
    var id = el.getAttribute('data-id');
    d().penyesuaian = d().penyesuaian.filter(function (p) { return p.id !== id; });
    BP.simpan();
    BP.tutupLapisan(function () { BP.toast('Penyesuaian dihapus'); BP.renderUlang(); });
  };

  /* ================= F-06/F-07 · Pindah antardompet ================= */

  function labelNominalPindah(dariId, keId, g) {
    if (g) return 'Setoran ' + g.nama;
    var j = BP.jenisPindah({ dari: dariId, ke: keId });
    return j === 'sisih' ? 'Pindah ke luar buku kas' : j === 'ambil' ? 'Ambil dari tabungan' : 'Pindah antardompet';
  }

  function infoPindah(dariId, keId, nominal, ubah) {
    var a = BP.cariDompet(dariId), b = BP.cariDompet(keId);
    if (!a || !b) return '';
    if (a.id === b.id) return ui.kotakInfo('Pilih dompet tujuan yang berbeda dengan dompet asal.', 'peringatan');
    var j = BP.jenisPindah({ dari: a.id, ke: b.id });
    var teks = j === 'sisih' ? 'Dicatat sebagai tabungan (disisihkan), bukan belanja.'
      : j === 'ambil' ? 'Masuk ke buku kas sebagai diambil dari tabungan, bukan pemasukan, jadi robo budgeting tidak membaginya lagi.'
      : a.bukuKas ? 'Pindah sesama dompet buku kas. Saldo buku kas tetap.' : 'Pindah sesama dompet di luar buku kas. Saldo buku kas tetap.';
    var g = BP.tujuanDompet(b.id);
    if (g && nominal > 0 && !ubah) {
      var t = BP.terkumpulTujuan(g) + nominal;
      teks += ' ' + g.nama + ' jadi ' + rp(t) + ' (' + H.formatPersenBatas(Math.min(t / BP.targetKini(g), 9.99)) + ').';
    }
    var html = ui.kotakInfo(esc(teks), '', j === 'sisih' ? 'celengan' : j === 'ambil' ? 'tunai' : 'pindah');
    var s = BP.saldoDompet()[a.id];
    if (!ubah && nominal > 0 && nominal > s) {
      html += ui.kotakInfo('Saldo ' + esc(a.nama) + ' tercatat ' + rp(s) + '. Kalau saldonya belum diperbarui, sesuaikan dulu lewat detail dompet.', 'emas', 'peringatan');
    }
    return html;
  }

  // Dompet di catatan pindah yang sudah dihapus. Mengubah nominal atau menghapus catatannya akan mengembalikan uang
  // ke dompet yang tidak ada lagi, jadi hilang dari total.
  function dompetHilang(p) {
    return [p.dari, p.ke].map(BP.cariDompet).filter(function (w) { return w && w.dihapus; })[0] || null;
  }

  hal.pindah = function (q) {
    var p = q.id ? BP.cariPindah(q.id) : null;
    if (q.id && !p) return ui.tidakDitemukan('Catatan pindah tidak ditemukan', 'Mungkin sudah dihapus.', '#/riwayat', 'Ke Riwayat', 'beranda m-riwayat');
    var g = p ? BP.cariTujuan(p.tujuanId) : BP.cariTujuan(q.tujuan);
    if (g && !p && g.status !== 'berjalan') g = null;
    var konteks = !!(p || q.dari || q.ke || g);
    // Dibuka dari Beranda atau tab Catat: setingkat tab Catat (tanpa panah kembali, kembali HP ke Beranda).
    var modeTab = !konteks && BP.statusRiwayat().rantai.length <= 1;
    var aktif = BP.dompetAktif();
    var segmen = modeTab ? '<div class="segmen" role="radiogroup" aria-label="Jenis transaksi">' + ui.radioSegmen('jenis', [['keluar', 'Pengeluaran'], ['masuk', 'Pemasukan'], ['pindah', 'Pindah']], 'pindah', 'jenis-pindah') + '</div>' : '';
    var kembali = g ? hrefTujuan(g.id) : q.dari ? hrefDompet(q.dari) : q.ke ? hrefDompet(q.ke) : p ? '#/riwayat' : '#/beranda';
    var o = { judul: p ? 'Ubah catatan pindah' : g ? 'Setor ke ' + g.nama : modeTab ? 'Catat transaksi' : 'Pindah saldo', nav: 'catat m-catat' };
    if (modeTab) o.judulAtas = true; else { o.kembali = kembali; o.tanpaNav = true; }
    function ada(id) { var w = BP.cariDompet(id); return !!(w && !w.dihapus); }
    // Dompet arsip yang masih bersaldo boleh dikosongkan walau hanya ada satu dompet aktif sebagai tujuannya.
    var pilihanKe = aktif.filter(function (w) { return w.id !== q.dari; }).length;
    if (!p && (ada(q.dari) ? pilihanKe < 1 : aktif.length < 2)) {
      o.html = '<div class="tumpuk-16 sempit">' + segmen + ui.kosong('pindah', 'Butuh minimal dua dompet', 'Pindah mencatat uang yang berpindah antardompet, misalnya dari rekening ke tunai atau ke tabungan. Tambah dompet dulu.', '<a class="tombol tombol-primer" href="#/dompet/tambah">Tambah dompet</a>') + '</div>';
      return o;
    }
    var dari = p ? p.dari : ada(q.dari) ? q.dari : g && BP.dompetBisaDipakai(g.dariDompetId) ? g.dariDompetId : '';
    var ke = p ? p.ke : ada(q.ke) ? q.ke : g && ada(g.dompetId) ? g.dompetId : '';
    if (!p) {
      if (!dari || dari === ke) {
        var calon = [BP.dompetPilihan()].concat(aktif.filter(function (w) { return w.bukuKas; }).map(function (w) { return w.id; }), aktif.map(function (w) { return w.id; }));
        dari = calon.filter(function (id) { return id && id !== ke && BP.dompetBisaDipakai(id); })[0] || '';
      }
      if (!ke || ke === dari) {
        var c2 = aktif.filter(function (w) { return !w.bukuKas && w.id !== dari; })[0] || aktif.filter(function (w) { return w.id !== dari; })[0];
        ke = c2 ? c2.id : '';
      }
    }
    var nominal = p ? p.nominal : (H.parseAngka(q.nominal) || (g ? BP.rencanaTujuan(g).setoranBulan || 0 : 0));
    var tanggal = p ? p.tanggal : (H.validISO(q.tanggal) ? q.tanggal : BP.hariIni());
    var catatan = p ? p.catatan : String(q.catatan || '').slice(0, 120);
    var saldo = BP.saldoDompet();
    var gLabel = g && g.dompetId === ke ? g : BP.tujuanDompet(ke);
    var hilang = p ? dompetHilang(p) : null, wLain = hilang && BP.cariDompet(hilang.id === p.dari ? p.ke : p.dari);
    o.html = '<form class="form-catat' + (p && !hilang ? ' ubah' : '') + '" data-form="pindah" novalidate>' +
      (p ? '<input type="hidden" name="idPindah" value="' + esc(p.id) + '">' : '') +
      (g ? '<input type="hidden" name="tujuanId" value="' + esc(g.id) + '">' : '') +
      '<input type="hidden" name="asal" value="' + (modeTab ? 'tab' : 'konteks') + '"><input type="hidden" name="kembali" value="' + esc(kembali) + '">' +
      '<div class="layar-catat"><div class="kiri tumpuk-16">' + segmen +
        (hilang ? ui.kotakInfo(esc(hilang.nama) + ' sudah dihapus, jadi nominal dan dompet di catatan ini dikunci supaya total uangmu tidak berubah. Tanggal dan catatannya masih bisa diubah.' +
          (wLain && !wLain.dihapus ? ' Kalau saldo ' + esc(wLain.nama) + ' tidak cocok, pakai <a href="#/dompet/sesuaikan?id=' + enc(wLain.id) + '">Sesuaikan saldo</a>.' : ''), 'emas', 'info') : '') +
        '<div class="kartu-nominal"><span class="ikon-kotak" aria-hidden="true">' + ikon(gLabel ? 'bendera' : 'pindah', 24) + '</span>' +
          '<div class="isi-nominal"><label for="nominal" id="labelNominal">' + esc(labelNominalPindah(dari, ke, gLabel)) + '</label><p class="galat" id="galatCatat" role="alert"></p><div class="baris-nominal"><b aria-hidden="true">Rp</b>' +
          '<input class="input-nominal" id="nominal" name="nominal" data-uang inputmode="numeric" autocomplete="off" enterkeyhint="done" placeholder="0" value="' + (nominal ? H.formatAngka(nominal) : '') + '" aria-describedby="galatCatat" data-ubah="pindah"' + (hilang ? ' readonly' : '') + '></div></div></div>' +
        '<div class="dua-dompet">' + ui.pilihDompet({ nama: 'dari', label: 'Dari', terpilih: dari, ganti: 'pindah', saldo: saldo, bolehDihapus: !!p }) +
          '<div class="pemisah-tukar"><button type="button" class="tombol-ikon tombol-tukar" data-aksi="tukar-dompet" aria-label="Tukar dompet asal dan tujuan">' + ikon('tukar', 20) + '</button></div>' +
          ui.pilihDompet({ nama: 'ke', label: 'Ke', terpilih: ke, ganti: 'pindah', saldo: saldo, bolehDihapus: !!p }) +
          '<div id="infoPindah" class="info-pindah tumpuk-8" aria-live="polite">' + infoPindah(dari, ke, nominal, !!p) + '</div></div>' +
        '<div class="baris-kecil">' +
          ui.isianTanggal({ label: 'Tanggal', nama: 'tanggal', nilai: tanggal, ringkas: true }) +
          '<label class="kolom-ikon">' + ikon('pensil', 18) + '<span class="sr">Catatan</span><input class="isian" name="catatan" maxlength="120" placeholder="Catatan (opsional)" value="' + esc(catatan) + '" enterkeyhint="done"></label>' +
        '</div></div>' +
      '<div class="dok-catat tumpuk">' + (hilang ? '' : BP.papanAngka()) +
        '<button class="tombol tombol-primer tombol-penuh" type="submit">' + ikon('centang', 20) + (p ? 'Simpan perubahan' : 'Simpan') + '</button></div></div>' +
      (p && !hilang ? '<div class="bawah-catat"><button class="tombol tombol-bahaya tombol-penuh" type="button" data-aksi="hapus-pindah"' + atrId(p.id) + '>' + ikon('sampah', 18) + 'Hapus catatan pindah</button></div>' : '') +
      '</form>';
    o.setelah = function (main) {
      var inp = BP.pasangPapan(main);
      if (inp && !p) { try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); } }
    };
    return o;
  };

  function perbaruiPindah(f) {
    if (!f || !f.elements.dari) return;
    var dari = f.elements.dari.value, ke = f.elements.ke.value;
    var g = f.elements.tujuanId ? BP.cariTujuan(f.elements.tujuanId.value) : null;
    if (!g || g.dompetId !== ke) g = BP.tujuanDompet(ke);
    var ubah = !!f.elements.idPindah;
    var lab = document.getElementById('labelNominal');
    if (lab) lab.textContent = labelNominalPindah(dari, ke, g);
    var info = document.getElementById('infoPindah');
    if (info) info.innerHTML = infoPindah(dari, ke, BP.nilaiUang(f.elements.nominal), ubah);
  }
  BP.saatGanti.pindah = function (el) { perbaruiPindah(el.form); };
  BP.saatKetik.pindah = function (el) { perbaruiPindah(el.form); };
  BP.saatGanti['jenis-pindah'] = function (el) { if (el.value !== 'pindah') BP.keCatatJenis(el.value); };

  function adaPilihan(sel, v) { return Array.prototype.some.call(sel.options, function (o) { return o.value === v; }); }
  aksi['tukar-dompet'] = function () {
    var f = document.querySelector('form[data-form="pindah"]');
    if (!f) return;
    var a = f.elements.dari, b = f.elements.ke, va = a.value, vb = b.value;
    if (!adaPilihan(a, vb) || !adaPilihan(b, va)) { BP.toast('Dompet yang diarsipkan tidak bisa dijadikan tujuan.'); return; }
    a.value = vb;
    b.value = va;
    BP.segarkanPilihDompet(a);
    BP.segarkanPilihDompet(b);
    perbaruiPindah(f);
  };

  form.pindah = function (f) {
    galat(f, '');
    var dt = d(), e = f.elements;
    var lama = e.idPindah ? BP.cariPindah(e.idPindah.value) : null;
    if (e.idPindah && !lama) { BP.toast('Catatan pindah tidak ditemukan.'); BP.ganti('#/riwayat'); return; }
    var nominal = BP.nilaiUang(e.nominal);
    if (nominal <= 0) return galat(f, 'Masukkan nominal lebih dari Rp0.', e.nominal);
    var a = BP.cariDompet(e.dari && e.dari.value), b = BP.cariDompet(e.ke && e.ke.value);
    var okA = a && (!a.dihapus || (lama && lama.dari === a.id)), okB = b && (!b.dihapus || (lama && lama.ke === b.id));
    if (!okA || !okB) return galat(f, 'Pilih dompet asal dan tujuan.');
    if (a.id === b.id) return galat(f, 'Dompet asal dan tujuan harus berbeda.', e.ke);
    var hilang = lama && dompetHilang(lama);
    if (hilang && (nominal !== lama.nominal || a.id !== lama.dari || b.id !== lama.ke)) {
      return galat(f, hilang.nama + ' sudah dihapus, jadi hanya tanggal dan catatannya yang bisa diubah.');
    }
    var tanggal = e.tanggal.value;
    if (!H.validISO(tanggal)) return galat(f, 'Pilih tanggal yang valid.', e.tanggal);
    // Pindah ke dompet tujuan = setoran tujuan itu.
    var g = e.tujuanId ? BP.cariTujuan(e.tujuanId.value) : null;
    if (!g || g.dompetId !== b.id) g = BP.tujuanDompet(b.id);
    if (!g && lama && lama.tujuanId) { var gl = BP.cariTujuan(lama.tujuanId); if (gl && gl.dompetId === b.id) g = gl; }
    var x = lama || { id: BP.uid(), dibuat: Date.now() };
    x.dari = a.id; x.ke = b.id; x.nominal = nominal; x.tanggal = tanggal;
    x.catatan = e.catatan.value.trim().slice(0, 120);
    x.tujuanId = g ? g.id : null;
    if (!lama) dt.pindah.push(x);
    BP.simpan();
    var j = BP.jenisPindah(x);
    var pesan = lama ? 'Perubahan tersimpan' : g ? 'Setoran ' + g.nama + ' ' + rp(nominal) + ' tercatat'
      : j === 'sisih' ? rp(nominal) + ' disisihkan ke ' + b.nama : j === 'ambil' ? rp(nominal) + ' diambil dari ' + a.nama : rp(nominal) + ' dipindahkan ke ' + b.nama;
    if (g && g.status === 'berjalan' && BP.terkumpulTujuan(g) >= BP.targetKini(g)) pesan += '. Target ' + g.nama + ' sudah terkumpul';
    BP.toast(pesan, 'centang');
    if (e.asal.value === 'tab') BP.ganti('#/beranda'); else BP.kembali(e.kembali.value || '#/beranda');
  };

  aksi['hapus-pindah'] = function (el) {
    var p = BP.cariPindah(el.getAttribute('data-id'));
    if (!p || dompetHilang(p)) return;
    BP.tanya({
      judul: 'Hapus catatan pindah ini?',
      isi: esc(BP.namaDompet(p.dari) + ' ke ' + BP.namaDompet(p.ke) + ' ' + rp(p.nominal) + ', ' + H.formatTanggal(p.tanggal, 'sedang')) + '. Saldo kedua dompet kembali seperti sebelum pindah.',
      ya: 'Hapus', bahaya: true
    }).then(function (ok) {
      if (!ok) return;
      d().pindah = d().pindah.filter(function (x) { return x.id !== p.id; });
      BP.simpan();
      BP.toast('Catatan pindah dihapus');
      BP.kembali('#/riwayat');
    });
  };

  /* ================= F-09 · Daftar tujuan ================= */

  function kartuRuang(rg) {
    if (!rg.bisa) {
      return '<section class="kartu tumpuk-8"><h2 class="judul-kecil" style="margin:0">Ruang menabung untuk tujuan pribadi</h2>' +
        '<p class="kecil redup">Belum bisa dihitung karena belum ada pemasukan di dompet buku kas. Catat pemasukan dan pengeluaranmu dulu.</p></section>';
    }
    var total = rg.total, pakai = rg.lain;
    var pil = total <= 0 ? ui.pil('Tidak ada ruang', 'merah') : pakai > total ? ui.pil('Melebihi ruang', 'merah') : pakai === total ? ui.pil('Terpakai penuh', 'emas') : ui.pil('Sisa ' + rp(total - pakai));
    var bagi = Math.max(total, pakai, 1);
    var seg = rg.rincian.map(function (x) {
      var w = BP.cariDompet(x.tujuan.dompetId);
      return '<span class="dw-' + (w && !w.dihapus ? w.warna : 'abu') + '" style="width:' + (x.setoran / bagi * 100).toFixed(2) + '%"></span>';
    }).join('');
    var legenda = rg.rincian.map(function (x) {
      var w = BP.cariDompet(x.tujuan.dompetId);
      return '<span class="item-legenda"><i class="dw-' + (w && !w.dihapus ? w.warna : 'abu') + '"></i>' + esc(x.tujuan.nama) + ' ' + rp(x.setoran) + '</span>';
    }).join('') + (total > pakai ? '<span class="item-legenda"><i class="sisa"></i>Sisa ' + rp(total - pakai) + '</span>' : '');
    var ket = 'Jatah kebutuhan ' + H.formatPersen(rg.persen) + ' (' + rp(rg.jatah) + ') dikurangi rata-rata pengeluaran ' + (rg.perkiraan ? 'bulan ini' : rg.bulan.length + ' bulan') + ' (' + rp(rg.pengeluaran) + ').';
    if (total <= 0) ket += ' Pengeluaranmu sudah melewati jatah kebutuhan, jadi belum ada ruang untuk tujuan pribadi.';
    else if (pakai >= total) ket += ' Tujuan baru akan butuh waktu lebih lama, kecuali setoran tujuan lain dikurangi.';
    var label = 'Ruang ' + rp(Math.max(0, total)) + ' per bulan. ' + rg.rincian.map(function (x) { return x.tujuan.nama + ' ' + rp(x.setoran); }).join(', ');
    return '<section class="kartu tumpuk-8 kartu-ruang" aria-labelledby="judulRuang"><div class="baris-antara"><h2 id="judulRuang" class="judul-kecil" style="margin:0">Ruang menabung untuk tujuan pribadi</h2>' + pil + '</div>' +
      ui.besar(rp(Math.max(0, total)), '', '<span class="kecil redup tebal"> per bulan</span>') +
      '<div class="bilah-ruang" role="img" aria-label="' + esc(label) + '">' + seg + '</div>' +
      (legenda ? '<div class="legenda-ruang">' + legenda + '</div>' : '') +
      '<p class="kecil redup">' + esc(ket) + '</p></section>';
  }

  // Rencana dana darurat: setoran per bulan = jatah pos dana darurat dari rata-rata pemasukan buku kas.
  BP.rencanaDanaDarurat = function (rg) {
    rg = rg || BP.ruangMenabung();
    var s = BP.statusDanaDarurat(), pDD = persenPos('danaDarurat', 0.15), jatah = Math.floor(rg.rataMasuk * pDD);
    var bIni = BP.bulanIni(), wId = s.dompet ? s.dompet.id : null;
    var sudah = wId ? d().pindah.some(function (p) { return p.ke === wId && p.tanggal.slice(0, 7) === bIni; })
      : d().danaDarurat.setoran.some(function (x) { return !x.dompetId && x.jenis !== 'tarik' && x.tanggal.slice(0, 7) === bIni; });
    var r = s.basis > 0 ? BP.hitungRencana({ target: s.target.awal, terkumpul: s.terkumpul, mode: 'setoran', setoran: jatah, sudahSetor: sudah }) : null;
    return { status: s, persen: pDD, jatah: jatah, rencana: r };
  };

  // Dana darurat dan pensiun tampil dengan kartu yang sama seperti tujuan pribadi, lengkap dengan bilah progresnya.
  // o.progres kosong = belum ada target, jadi hanya keterangan dan panah.
  function kartuPos(o) {
    var rencana = '<span class="kecil redup">' + esc(o.rencana.filter(Boolean).join(' · ')) + '</span>';
    var gambar = '<span class="ikon-bulat">' + ikon(o.ikon, 20) + '</span>', ket = '<span class="kecil redup">' + esc(o.ket) + '</span>';
    if (o.progres == null) {
      return '<a class="kartu kartu-tautan baris" href="' + o.href + '">' + gambar + '<div class="isi-penuh tumpuk-4"><strong>' + o.judul + '</strong>' + ket + rencana + '</div>' + ikon('kanan', 20) + '</a>';
    }
    return '<a class="kartu kartu-tautan kartu-tujuan tumpuk-8" href="' + o.href + '">' +
      '<div class="baris">' + gambar + '<div class="isi-penuh tumpuk-4"><div class="baris-antara"><strong>' + o.judul + '</strong><strong class="angka">' + o.persen + '</strong></div>' + ket + '</div></div>' +
      ui.progres(o.progres, '', 'Progres ' + o.judul) + rencana + '</a>';
  }

  function kartuDanaDarurat(rg) {
    var x = BP.rencanaDanaDarurat(rg), s = x.status, r = x.rencana, ada = s.basis > 0;
    return kartuPos({
      href: '#/budget?tab=dana-darurat', ikon: 'perisai', judul: 'Dana darurat',
      progres: ada ? Math.min(1, s.progresAwal) : null, persen: ada ? H.formatPersenBatas(Math.min(s.progresAwal, 9.99)) : '',
      ket: ada ? rp(s.terkumpul) + ' dari ' + rp(s.target.awal) : 'Target dihitung setelah ada catatan pengeluaran',
      rencana: ['Pos ' + H.formatPersen(x.persen), x.jatah > 0 ? rp(x.jatah) + '/bulan' : '', !ada ? '' : r.tercapai ? 'target awal tercapai' : r.n ? H.namaBulan(r.bulanSelesai) : '']
    });
  }

  function kartuPensiun(rg, saldo) {
    var ps = d().pensiun, pP = persenPos('pensiun', 0.10);
    var w = BP.cariDompet(ps.dompetId), terkumpul = w && !w.dihapus ? Math.max(0, saldo[w.id] || 0) : 0;
    var setoran = ps.setoran || Math.floor(rg.rataMasuk * pP);
    var frac = ps.target ? terkumpul / ps.target : 0;
    return kartuPos({
      href: '#/pensiun', ikon: 'celengan', judul: 'Pensiun',
      progres: ps.target ? Math.min(1, frac) : null, persen: H.formatPersenBatas(Math.min(frac, 9.99), 1, frac < 0.1 ? 1 : 0),
      ket: ps.target ? rp(terkumpul) + ' dari ' + rp(ps.target) : w ? 'Terkumpul ' + rp(terkumpul) : 'Belum ada dompet pensiun',
      rencana: ['Pos ' + H.formatPersen(pP), setoran ? rp(setoran) + '/bulan' : '', 'lihat simulasi']
    });
  }

  function ketRencana(r, g) {
    return r.tercapai ? 'Target sudah terkumpul' : r.lewat ? 'Lewat dari target ' + H.namaBulan(g.bulanTarget) + ', kurang ' + rp(r.sisa) : r.n ? rp(r.setoranBulan) + '/bulan · ' + H.namaBulan(r.bulanSelesai) : r.tanpaSetoran ? 'Setoran per bulan belum diisi' : 'Butuh lebih dari 50 tahun';
  }
  BP.ketRencana = ketRencana;

  function kartuTujuan(g, saldo) {
    var w = BP.cariDompet(g.dompetId), r = BP.rencanaTujuan(g, saldo), t = BP.terkumpulTujuan(g, saldo);
    return '<a class="kartu kartu-tautan kartu-tujuan tumpuk-8' + (w && !w.dihapus ? ' dw-' + w.warna : '') + '" href="' + hrefTujuan(g.id) + '">' +
      '<div class="baris">' + ikonTujuan(g) + '<div class="isi-penuh tumpuk-4"><div class="baris-antara"><strong>' + esc(g.nama) + '</strong><strong class="angka">' + H.formatPersenBatas(r.progres) + '</strong></div>' +
      '<span class="kecil redup">' + rp(t) + ' dari ' + rp(r.target) + '</span></div></div>' +
      ui.progres(r.progres, '', 'Progres ' + g.nama) + '<span class="kecil redup">' + esc(ketRencana(r, g)) + '</span></a>';
  }

  function barisSelesai(g, saldo) {
    var w = BP.cariDompet(g.dompetId), kini = BP.hariIni();
    var tS = g.terkumpulSelesai != null ? g.terkumpulSelesai : 0;
    var ket;
    if (g.status === 'tercapai') {
      ket = tS < g.target ? 'Tercapai · ' + rp(tS) + ' dari ' + rp(g.target) + ' · ditandai ' + (g.selesai === kini ? 'hari ini' : H.formatTanggal(g.selesai, 'sedang'))
        : 'Tercapai · ' + rp(tS) + ' terkumpul' + (g.selesai ? ' · ' + H.namaBulan(g.selesai.slice(0, 7)) : '');
    } else {
      ket = 'Dibatalkan' + (w && !w.dihapus ? ' · Saldo ' + rp(saldo[w.id] || 0) + ' tetap di ' + w.nama : '');
    }
    return ui.barisMenu({ href: hrefTujuan(g.id), ikon: g.status === 'tercapai' ? 'centang' : 'tutup', warna: g.status === 'tercapai' ? '' : 'netral', judul: g.nama, ket: esc(ket) });
  }

  hal.tujuan = function () {
    var dt = d(), saldo = BP.saldoDompet(), rg = BP.ruangMenabung(null, saldo);
    var aktif = BP.tujuanAktif();
    var selesai = dt.tujuan.filter(function (g) { return g.status !== 'berjalan'; }).sort(function (a, b) { return (a.selesai || '') < (b.selesai || '') ? 1 : -1; });
    var html = '<div class="tumpuk-16 sempit">' + kartuRuang(rg) +
      '<section class="tumpuk-8"><div class="judul-bagian"><h2>Dari robo budgeting</h2><span class="kecil redup">2 tujuan</span></div>' +
        kartuDanaDarurat(rg) + kartuPensiun(rg, saldo) + '</section>' +
      '<section class="tumpuk-8"><div class="judul-bagian"><h2>Tujuan pribadi</h2><span class="kecil redup">' + aktif.length + ' tujuan</span></div>' +
        (aktif.length ? aktif.map(function (g) { return kartuTujuan(g, saldo); }).join('')
          : '<div class="kartu">' + ui.kosong('bendera', 'Belum ada tujuan pribadi', 'Misalnya motor, liburan, atau biaya kuliah. Budget+ menghitung setoran per bulan atau kapan tujuanmu tercapai.') + '</div>') + '</section>';
    if (selesai.length) {
      html += '<section class="tumpuk-8"><div class="judul-bagian"><h2>Selesai</h2><span class="kecil redup">' + selesai.length + ' tujuan</span></div>' +
        '<div class="kartu-daftar">' + selesai.map(function (g) { return barisSelesai(g, saldo); }).join('') + '</div></section>';
    }
    html += '<a class="tombol tombol-primer tombol-penuh" href="#/tujuan/baru">' + ikon('tambah', 20) + 'Buat tujuan</a>' +
      '<p class="catatan-kaki">Uang tetap di rekening atau aplikasimu. Budget+ hanya mencatat dan menghitung.</p></div>';
    return { judul: 'Tujuan', kembali: '#/lainnya', nav: 'lainnya m-tujuan', html: html };
  };

  /* ================= F-10/F-11 · Buat dan ubah tujuan (kalkulator dua arah) ================= */

  function tebakIkon(nama) {
    var n = String(nama || '').toLowerCase();
    var peta = [[/motor/, 'motor'], [/mobil|kendaraan/, 'bensin'], [/libur|wisata|mudik|pesawat|trip|gunung|rinjani|jalan-jalan/, 'pesawat'],
      [/laptop|ponsel|hp\b|gawai|kamera|komputer/, 'gawai'], [/kuliah|sekolah|kursus|pendidikan|wisuda|skripsi/, 'toga'],
      [/nikah|menikah|lamaran|cincin/, 'cincin'], [/rumah|kos|kontrak|renovasi/, 'rumah'], [/umrah|umroh|haji/, 'kabah'],
      [/kurban|qurban|sedekah|wakaf/, 'hati'], [/anak|bayi|lahiran/, 'anak'], [/hadiah|kado/, 'hadiah'], [/emas|logam mulia/, 'emas'],
      [/usaha|bisnis|modal|toko/, 'toko'], [/kucing|anjing|hewan/, 'hewan']];
    for (var i = 0; i < peta.length; i++) if (peta[i][0].test(n)) return peta[i][1];
    return 'celengan';
  }
  function warnaBaru() {
    var pakai = {}, L = BP.dompetAda();
    L.forEach(function (w) { pakai[w.warna] = true; });
    var urut = ['oranye', 'merah-muda', 'kuning', 'biru', 'ungu', 'hijau', 'merah'];
    return urut.filter(function (w) { return !pakai[w]; })[0] || urut[L.length % urut.length];
  }

  // Dompet yang boleh dipakai menyimpan tujuan: belum dipakai dana darurat, pensiun, atau tujuan lain. Di luar buku kas lebih dulu.
  function dompetSimpanan(g) {
    var dt = d(), dipakai = {};
    if (dt.danaDarurat.dompetId) dipakai[dt.danaDarurat.dompetId] = true;
    if (dt.pensiun.dompetId) dipakai[dt.pensiun.dompetId] = true;
    BP.tujuanAktif().forEach(function (x) { if (x.dompetId && (!g || x.id !== g.id)) dipakai[x.dompetId] = true; });
    var L = BP.dompetAktif().filter(function (w) { return !dipakai[w.id] || (g && w.id === g.dompetId); });
    if (g && g.dompetId && !L.some(function (w) { return w.id === g.dompetId; })) {
      var w0 = BP.cariDompet(g.dompetId);
      if (w0 && !w0.dihapus) L.push(w0);
    }
    return L.filter(function (w) { return !w.bukuKas; }).concat(L.filter(function (w) { return w.bukuKas; }));
  }

  function halamanFormTujuan(g) {
    var saldo = BP.saldoDompet();
    var L = dompetSimpanan(g);
    var pilih = g ? (g.dompetId && L.some(function (w) { return w.id === g.dompetId; }) ? g.dompetId : BARU) : BARU;
    var mode = g ? g.mode : 'setoran';
    var bulanTarget = g && g.bulanTarget ? g.bulanTarget : H.tambahBulan(BP.bulanIni(), 12);
    var hari = g ? g.hariSetor : 25, oto = g ? g.otomatis : true, naik = g ? g.kenaikan : 0;
    var dari = g && BP.dompetBisaDipakai(g.dariDompetId) ? g.dariDompetId : (BP.dompetAktif().filter(function (w) { return w.bukuKas; })[0] || {}).id;
    var html = '<form class="tumpuk-16 sempit" data-form="tujuan" novalidate>' + (g ? '<input type="hidden" name="idTujuan" value="' + esc(g.id) + '">' : '') +
      '<label class="kolom"><span>Nama tujuan</span><input class="isian" name="nama" maxlength="40" autocomplete="off" placeholder="Contoh: Motor, Liburan, Laptop kuliah" value="' + esc(g ? g.nama : '') + '" data-ubah="hitung-tujuan"></label>' +
      // Dengan kenaikan harga, yang diisi adalah harga sekarang.
      ui.isianUang({ label: 'Target dana', nama: 'target', nilai: g ? BP.targetKini(g) : 0, ketik: 'hitung-tujuan', wajib: true,
        bantuan: g && BP.targetKini(g) !== g.target ? 'Harga sekarang. Semula ' + rp(g.target) + ' pada ' + H.namaBulan(g.targetSejak.slice(0, 7)) + ', naik ' + teksNaik(g.kenaikan) + ' per tahun.' : '' }) +
      ui.pilihDompet({ nama: 'simpan', label: 'Disimpan di dompet', labelDiAtas: true, judul: 'Simpan di dompet mana?', terpilih: pilih, ganti: 'hitung-tujuan', saldo: saldo, daftar: L, luarDulu: true, bantuan: 'bantuSimpan',
        baru: { nilai: BARU, nama: 'Dompet baru', ket: 'Dibuat di luar buku kas saat tujuan ini disimpan' } }) +
      '<div id="kolomTerkumpul"' + (pilih === BARU ? '' : ' hidden') + '>' + ui.isianUang({ label: 'Sudah terkumpul (opsional)', nama: 'terkumpul', ketik: 'hitung-tujuan', bantuan: 'Uang yang sudah kamu sisihkan untuk tujuan ini. Jadi saldo awal dompet barunya.' }) + '</div>' +
      '<fieldset class="tumpuk-8"><legend class="label-kolom">Hitung dari</legend><div class="segmen" role="radiogroup" aria-label="Hitung dari">' +
        ui.radioSegmen('mode', [['setoran', 'Setoran per bulan'], ['tanggal', 'Tanggal tercapai']], mode, 'hitung-tujuan') + '</div></fieldset>' +
      '<div id="kolomSetoran"' + (mode === 'tanggal' ? ' hidden' : '') + '>' + ui.isianUang({ label: 'Bisa menabung per bulan', nama: 'setoran', nilai: g && g.mode === 'setoran' ? g.setoran : 0, ketik: 'hitung-tujuan' }) + '</div>' +
      ui.isianBulan({ label: 'Mau tercapai', nama: 'bulanTarget', nilai: bulanTarget, jumlah: 180, judul: 'Mau tercapai kapan?', ganti: 'hitung-tujuan', idKolom: 'kolomTanggal', sembunyi: mode === 'setoran' }) +
      ui.isianHari({ label: 'Setor tiap', nama: 'hariSetor', nilai: hari, maks: 28, judul: 'Setor tiap tanggal berapa?', ganti: 'hitung-tujuan', ket: 'Sampai tanggal 28 supaya selalu ada di setiap bulan.' }) +
      '<div class="kartu tumpuk-8"><div class="baris"><div class="isi-penuh tumpuk-4"><label class="tebal" for="pakaiNaik">Hitung kenaikan harga (opsional)</label>' +
          '<span class="kecil redup">Untuk barang yang harganya biasa naik, misalnya kendaraan.</span></div>' +
          '<label class="sakelar"><input type="checkbox" role="switch" id="pakaiNaik" name="pakaiNaik"' + (naik ? ' checked' : '') + ' data-ganti="hitung-tujuan"><span></span></label></div>' +
        '<label class="kolom" id="kolomNaik"' + (naik ? '' : ' hidden') + '><span>Kenaikan per tahun</span><span class="isian-akhiran"><input class="isian" name="kenaikan" inputmode="decimal" maxlength="4" autocomplete="off" placeholder="5" value="' + (naik ? teksNaik(naik).replace('%', '') : '') + '" data-ubah="hitung-tujuan"><b>%</b></span></label></div>' +
      '<section class="kartu tumpuk-8 hasil-tujuan" id="hasilTujuan" aria-live="polite"></section>' +
      '<div class="kartu tumpuk-8"><div class="baris"><div class="isi-penuh tumpuk-4"><label class="tebal" for="otomatis">Ingatkan setoran tiap bulan</label>' +
          '<span class="kecil redup">Lewat Auto Catat. Saat jatuh tanggal, muncul pengingat untuk mencatat pindah ke dompet tujuan.</span></div>' +
          '<label class="sakelar"><input type="checkbox" role="switch" id="otomatis" name="otomatis"' + (oto ? ' checked' : '') + ' data-ganti="hitung-tujuan"><span></span></label></div>' +
        '<div id="kolomDari"' + (oto ? '' : ' hidden') + '>' + ui.pilihDompet({ nama: 'dari', label: 'Dari', judul: 'Dipindah dari dompet mana?', terpilih: dari, saldo: saldo }) + '</div></div>' +
      '<p class="galat" role="alert"></p>' +
      '<button class="tombol tombol-primer tombol-penuh" type="submit">' + (g ? 'Simpan perubahan' : 'Simpan tujuan') + '</button>' +
      '<p class="catatan-kaki">Menabung dulu sebelum membeli membantumu terhindar dari cicilan berbunga. Hitungan lurus tanpa imbal hasil.</p></form>';
    return {
      judul: g ? 'Ubah rencana' : 'Buat tujuan', kembali: g ? hrefTujuan(g.id) : '#/tujuan', nav: 'lainnya m-tujuan', html: html,
      setelah: function (main) { hitungTujuan(main.querySelector('form[data-form="tujuan"]')); }
    };
  }

  hal['tujuan/baru'] = function () { return halamanFormTujuan(null); };
  hal['tujuan/ubah'] = function (q) {
    var g = BP.cariTujuan(q.id);
    if (!g) return ui.tidakDitemukan('Tujuan tidak ditemukan', 'Mungkin sudah dihapus.', '#/tujuan', 'Ke daftar tujuan', 'lainnya m-tujuan');
    return halamanFormTujuan(g);
  };

  function bacaTujuan(f) {
    var e = f.elements, g = e.idTujuan ? BP.cariTujuan(e.idTujuan.value) : null;
    var simpan = e.simpan.value, saldo = BP.saldoDompet();
    var k = H.parseDesimal(e.kenaikan.value);
    var m = {
      g: g, nama: e.nama.value.trim().slice(0, 40), target: BP.nilaiUang(e.target), simpan: simpan,
      terkumpul: simpan === BARU ? BP.nilaiUang(e.terkumpul) : Math.max(0, saldo[simpan] || 0),
      mode: BP.nilaiRadio(f, 'mode') === 'tanggal' ? 'tanggal' : 'setoran', setoran: BP.nilaiUang(e.setoran),
      bulanTarget: e.bulanTarget.value, hariSetor: Number(e.hariSetor.value) || 25,
      kenaikan: e.pakaiNaik.checked && isFinite(k) && k > 0 ? Math.round(k * 10) / 10 : 0,
      otomatis: !!e.otomatis.checked, dari: e.dari ? e.dari.value : null, pilihan: BP.nilaiRadio(f, 'pilihan')
    };
    // Pratinjau memakai aturan yang sama dengan rencana sesudah disimpan.
    var bIni = BP.bulanIni(), u = { id: g ? g.id : null, dompetId: simpan === BARU ? null : simpan, dariDompetId: m.dari, otomatis: m.otomatis, hariSetor: m.hariSetor,
      dibuat: g ? g.dibuat : BP.hariIni(), dilewati: g ? g.dilewati : [] };
    m.sudahSetor = BP.sudahSetorBulan(u, bIni) || u.dilewati.indexOf(bIni) >= 0;
    m.menunggu = BP.setoranMenunggu(u, simpan === BARU);
    return m;
  }
  var NAIK_MAKS = 50;
  function rencanaDari(m, ganti) {
    var o = { target: m.target, terkumpul: m.terkumpul, mode: m.mode, setoran: m.setoran, bulanTarget: m.bulanTarget, hariSetor: m.hariSetor, kenaikan: m.kenaikan, sudahSetor: m.sudahSetor, menunggu: m.menunggu };
    if (ganti) Object.keys(ganti).forEach(function (k) { o[k] = ganti[k]; });
    return BP.hitungRencana(o);
  }
  function rinci(label, nilai, kelas) {
    return '<div class="baris-antara kecil' + (kelas ? ' ' + kelas : '') + '"><span>' + esc(label) + '</span><span class="angka">' + nilai + '</span></div>';
  }

  function hitungTujuan(f) {
    if (!f) return;
    var el = f.querySelector('#hasilTujuan');
    var m = bacaTujuan(f);
    f.querySelector('#kolomSetoran').hidden = m.mode !== 'setoran';
    f.querySelector('#kolomTanggal').hidden = m.mode !== 'tanggal';
    f.querySelector('#kolomNaik').hidden = !f.elements.pakaiNaik.checked;
    f.querySelector('#kolomDari').hidden = !m.otomatis;
    f.querySelector('#kolomTerkumpul').hidden = m.simpan !== BARU;
    var ws = BP.cariDompet(m.simpan), bantu = f.querySelector('#bantuSimpan');
    if (bantu) {
      bantu.textContent = m.simpan === BARU ? 'Budget+ membuat dompet “' + ('Tabungan ' + (m.nama || 'tujuan')).slice(0, 30) + '” di luar buku kas. Saldonya jadi progres tujuan ini.'
        : ws && ws.bukuKas ? 'Dompet ini dihitung di buku kas, jadi tabungannya bisa ikut terpakai belanja. Sebaiknya pilih dompet di luar buku kas.'
        : 'Dompet di luar buku kas. Saldonya jadi progres awal' + (m.target > 0 ? ': ' + H.formatPersenBatas(Math.min(1, m.terkumpul / m.target)) : '') + '.';
    }
    if (!el) return;
    if (!(m.target > 0)) { el.innerHTML = '<p class="kecil redup">Isi target dana untuk melihat perkiraan.</p>'; return; }
    if (m.kenaikan > NAIK_MAKS) { el.innerHTML = ui.kotakInfo('Kenaikan harga paling tinggi ' + NAIK_MAKS + '% per tahun.', 'peringatan'); return; }
    var r = rencanaDari(m), h = '';
    if (r.tercapai) {
      el.innerHTML = '<strong>Saldo dompet ini sudah mencapai target.</strong><span class="kecil redup">Sesudah disimpan, kamu bisa langsung menandainya tercapai.</span>';
      return;
    }
    if (r.tanpaSetoran) { el.innerHTML = '<p class="kecil redup">Isi berapa yang bisa kamu tabung per bulan untuk melihat kapan tujuanmu tercapai.</p>'; return; }
    if (r.terlaluLama) { el.innerHTML = ui.kotakInfo('Dengan setoran ini, target butuh lebih dari 50 tahun. Naikkan setoran atau turunkan target.', 'peringatan'); return; }
    if (m.mode === 'tanggal' && r.lewat) { el.innerHTML = ui.kotakInfo('Setoran berikutnya paling cepat ' + H.namaBulan(r.mulai) + '. Pilih bulan itu atau sesudahnya.', 'peringatan'); return; }
    if (m.mode === 'tanggal') {
      var thnSama = r.mulai.slice(0, 4) === r.bulanSelesai.slice(0, 4);
      h += '<span class="label redup">Perlu menabung</span>' + ui.besar(rp(r.setoranBulan), '', '<span class="kecil redup tebal"> per bulan</span>') +
        '<span class="kecil">' + r.n + ' kali setor dari ' + (thnSama ? H.namaBulanSaja(r.mulai) : H.namaBulan(r.mulai)) + ' sampai ' + H.namaBulan(r.bulanSelesai) + ', tiap tanggal ' + r.hariSetor + '.</span>';
    } else {
      h += '<span class="label redup">Perkiraan tercapai</span><strong class="besar">' + H.namaBulan(r.bulanSelesai) + '</strong>' +
        '<span class="kecil">' + r.n + ' kali setor ' + rp(r.setoranBulan) + ', mulai ' + H.formatTanggal(r.tanggalMulai, 'penuh') + '.</span>';
    }
    if (m.kenaikan) h += '<span class="kecil redup">Dengan kenaikan ' + teksNaik(m.kenaikan) + ' per tahun, target saat tercapai sekitar ' + rp(r.targetAkhir) + '.</span>';
    h += '<div class="jejak-tujuan">' + ui.progres(r.progres, '', 'Progres awal') +
      '<div class="baris-antara kecil redup"><span>' + H.namaBulan(BP.bulanIni()) + ' · <span class="utuh">' + H.formatRingkas(m.terkumpul) + '</span></span><span class="kanan">' + H.namaBulan(r.bulanSelesai) + ' · <span class="utuh">' + H.formatRingkas(r.targetAkhir) + '</span></span></div></div>';
    var rg = BP.ruangMenabung(m.g ? m.g.id : null);
    if (!rg.bisa) {
      h += ui.kotakInfo('Ruang menabung belum bisa dicek karena belum ada pemasukan di dompet buku kas.');
    } else {
      var cukup = r.setoranBulan <= rg.ruang;
      var kurang = r.setoranBulan - Math.max(0, rg.ruang);
      h += '<div class="cek-ruang tumpuk-4 ' + (cukup ? 'pas' : 'lebih') + '"><strong>' + (cukup ? 'Pas dengan ruang menabungmu' : 'Melebihi ruang menabungmu') + '</strong>' +
        rinci('Jatah kebutuhan (' + H.formatPersen(rg.persen) + ')', rp(rg.jatah)) + rinci('Rata-rata pengeluaran', '−' + rp(rg.pengeluaran)) +
        rinci('Setoran tujuan lain', '−' + rp(rg.lain)) + rinci('Ruang menabung', rp(rg.ruang), 'tebal') +
        (cukup ? '' : rinci('Kurang per bulan', rp(kurang), 'tebal merah')) + '</div>';
      if (!cukup) {
        var ruangBulat = Math.floor(Math.max(0, rg.ruang) / 1000) * 1000;
        var alt = ruangBulat > 0 ? rencanaDari(m, { mode: 'setoran', setoran: ruangBulat }) : null;
        var bisaMundur = !!(alt && alt.n && !alt.terlaluLama);
        var pil = m.pilihan === 'tetap' || !bisaMundur ? 'tetap' : 'mundur';
        h += '<fieldset class="tumpuk-8"><legend class="label-kolom">Pilih salah satu</legend>' +
          (bisaMundur ? kartuPilihan('mundur', m.mode === 'tanggal' ? 'Mundurkan ke ' + H.namaBulan(alt.bulanSelesai) : 'Kurangi setoran ke ' + rp(ruangBulat),
            (m.mode === 'tanggal' ? rp(ruangBulat) + ' per bulan, sesuai ruang menabung.' : 'Tercapai ' + H.namaBulan(alt.bulanSelesai) + ', sesuai ruang menabung.') + ' Disarankan.', pil === 'mundur') : '') +
          kartuPilihan('tetap', m.mode === 'tanggal' ? 'Tetap ' + H.namaBulan(r.bulanSelesai) : 'Tetap ' + rp(r.setoranBulan) + ' per bulan',
            'Kurangi pengeluaran atau setoran tujuan lain sekitar ' + rp(kurang) + ' per bulan.', pil === 'tetap') + '</fieldset>';
      }
    }
    el.innerHTML = h;
  }

  BP.saatKetik['hitung-tujuan'] = function (el) {
    if (el.name === 'kenaikan') {
      var v = el.value.replace(/[^0-9,.]/g, '').replace('.', ',');
      var i = v.indexOf(',');
      if (i >= 0) v = v.slice(0, i + 1) + v.slice(i + 1).replace(/,/g, '').slice(0, 1);
      if (v !== el.value) el.value = v;
    }
    hitungTujuan(el.form);
  };
  BP.saatGanti['hitung-tujuan'] = function (el) {
    hitungTujuan(el.form);
    if (el.name === 'pakaiNaik' && el.checked && el.form.elements.kenaikan) el.form.elements.kenaikan.focus();
  };

  form.tujuan = function (f) {
    galat(f, '');
    var e = f.elements, m = bacaTujuan(f);
    if (e.idTujuan && !m.g) { BP.toast('Tujuan tidak ditemukan.'); BP.ganti('#/tujuan'); return; }
    if (!m.nama) return galat(f, 'Isi nama tujuan.', e.nama);
    if (!(m.target > 0)) return galat(f, 'Isi target dana lebih dari Rp0.', e.target);
    if (m.simpan !== BARU) {
      var ws = BP.cariDompet(m.simpan);
      if (!ws || ws.dihapus) return galat(f, 'Pilih dompet penyimpanan.', e.simpan);
    }
    if (m.mode === 'setoran' && !(m.setoran > 0)) return galat(f, 'Isi berapa yang bisa kamu tabung per bulan.', e.setoran);
    if (e.pakaiNaik.checked && !(m.kenaikan > 0)) return galat(f, 'Isi kenaikan harga per tahun, misalnya 5.', e.kenaikan);
    if (m.kenaikan > NAIK_MAKS) return galat(f, 'Kenaikan harga paling tinggi ' + NAIK_MAKS + '% per tahun.', e.kenaikan);
    if (m.otomatis && !BP.dompetBisaDipakai(m.dari)) return galat(f, 'Pilih dompet asal setoran.', e.dari);
    if (m.otomatis && m.dari === m.simpan) return galat(f, 'Dompet asal setoran harus berbeda dengan dompet penyimpanan.', e.dari);
    var r = rencanaDari(m);
    if (m.mode === 'tanggal' && r.lewat) return galat(f, 'Setoran berikutnya paling cepat ' + H.namaBulan(r.mulai) + '. Pilih bulan itu atau sesudahnya.', e.bulanTarget);
    if (r.terlaluLama) return galat(f, 'Dengan setoran ini, target butuh lebih dari 50 tahun. Naikkan setoran atau turunkan target.', e.setoran);
    var mode = m.mode, setoran = m.mode === 'setoran' ? m.setoran : r.setoranBulan, bulanTarget = m.mode === 'tanggal' ? m.bulanTarget : null;
    if (m.pilihan === 'mundur' && !r.tercapai) {
      var rg = BP.ruangMenabung(m.g ? m.g.id : null), ruangBulat = Math.floor(Math.max(0, rg.ruang) / 1000) * 1000;
      if (rg.bisa && ruangBulat > 0 && r.setoranBulan > rg.ruang) { mode = 'setoran'; setoran = ruangBulat; bulanTarget = null; }
    }
    var dt = d(), g = m.g, idDompet = m.simpan;
    if (idDompet === BARU) {
      var w = { id: BP.uid(), nama: ('Tabungan ' + m.nama).slice(0, 30), ikon: tebakIkon(m.nama), warna: warnaBaru(), bukuKas: false, saldoAwal: m.terkumpul, dibuat: BP.hariIni(), arsip: null, dihapus: null, urut: urutBaru() };
      var nomor = 2;
      while (BP.dompetAda().some(function (x) { return x.nama.toLowerCase() === w.nama.toLowerCase(); })) w.nama = ('Tabungan ' + m.nama).slice(0, 27) + ' ' + nomor++;
      dt.dompet.push(w);
      idDompet = w.id;
    }
    if (!g) {
      g = { id: BP.uid(), dilewati: [], status: 'berjalan', selesai: null, terkumpulSelesai: null, dibuat: BP.hariIni() };
      dt.tujuan.push(g);
    }
    // Kenaikan harga dihitung sejak target ini ditulis. Bila target dan kenaikannya tidak diubah, tanggalnya tetap.
    if (!m.g || m.target !== BP.targetKini(g) || m.kenaikan !== g.kenaikan) { g.target = m.target; g.targetSejak = BP.hariIni(); }
    g.nama = m.nama; g.dompetId = idDompet; g.mode = mode; g.setoran = setoran; g.bulanTarget = bulanTarget;
    g.hariSetor = m.hariSetor; g.kenaikan = m.kenaikan; g.otomatis = m.otomatis;
    g.dariDompetId = BP.dompetBisaDipakai(m.dari) && m.dari !== idDompet ? m.dari : null;
    if (g.otomatis && !g.dariDompetId) g.otomatis = false;
    BP.simpan();
    BP.toast(m.g ? 'Rencana ' + g.nama + ' diperbarui' : 'Tujuan ' + g.nama + ' dibuat', 'centang');
    if (m.g) BP.kembali(hrefTujuan(g.id)); else BP.ganti(hrefTujuan(g.id));
  };

  /* ================= F-12 · Detail tujuan ================= */

  hal['tujuan/detail'] = function (q) {
    var g = BP.cariTujuan(q.id);
    if (!g) return ui.tidakDitemukan('Tujuan tidak ditemukan', 'Mungkin sudah dihapus.', '#/tujuan', 'Ke daftar tujuan', 'lainnya m-tujuan');
    var saldo = BP.saldoDompet(), w = BP.cariDompet(g.dompetId), wOk = !!(w && !w.dihapus);
    var berjalan = g.status === 'berjalan';
    var r = BP.rencanaTujuan(g, saldo), t = BP.terkumpulTujuan(g, saldo);
    var tampilT = berjalan || g.terkumpulSelesai == null ? t : g.terkumpulSelesai, target = berjalan ? r.target : g.target;
    var prog = target > 0 ? Math.min(1, tampilT / target) : 0;
    var a = atrId(g.id);
    var html = '<div class="tumpuk-16 sempit">' +
      '<section class="kartu tumpuk-8 kepala-tujuan' + (wOk ? ' dw-' + w.warna : '') + '">' +
        '<div class="baris">' + ikonTujuan(g, 22) + '<div class="isi-penuh tumpuk-4"><div class="baris-antara"><span class="label redup">Terkumpul</span>' +
          (berjalan ? '' : ui.pil(g.status === 'tercapai' ? 'Tercapai' : 'Dibatalkan', g.status === 'tercapai' ? '' : 'netral')) + '</div>' +
          ui.besar(rp(tampilT)) + '<span class="kecil redup">dari target ' + rp(target) + '</span></div></div>' +
        ui.progres(prog, '', 'Progres ' + g.nama) +
        '<div class="baris-antara kecil"><span class="tebal">' + H.formatPersenBatas(prog) + ' tercapai</span><span>' + (tampilT < target ? 'Kurang ' + rp(target - tampilT) : 'Target terkumpul') + '</span></div></section>';
    if (berjalan) {
      if (r.tercapai) {
        html += '<div class="kotak-info">' + ikon('centang', 20) + '<div class="tumpuk-8"><span>Saldo ' + esc(wOk ? w.nama : 'dompetnya') + ' sudah mencapai target. Tandai tercapai supaya setorannya berhenti.</span>' +
          '<button type="button" class="tombol tombol-kecil tombol-primer" data-aksi="minta-tercapai"' + a + ' style="align-self:flex-start">Tandai tercapai</button></div></div>';
      } else if (r.lewat) {
        html += '<div class="kotak-info emas">' + ikon('peringatan', 20) + '<div class="tumpuk-8"><span>Rencananya selesai ' + H.namaBulan(g.bulanTarget) + ', tetapi masih kurang ' + rp(r.sisa) + '. Pilih bulan baru atau ubah setorannya.</span>' +
          '<a class="tombol tombol-kecil tombol-primer" href="#/tujuan/ubah?id=' + enc(g.id) + '" style="align-self:flex-start">Ubah rencana</a></div></div>';
      } else if (r.n) {
        var rg = BP.ruangMenabung(g.id, saldo);
        var lebih = rg.bisa && r.setoranBulan > rg.ruang;
        html += '<section class="kartu tumpuk-4"><span class="label redup">' + (g.mode === 'tanggal' ? 'Target tercapai' : 'Tercapai sekitar') + '</span>' +
          '<strong class="sedang">' + H.namaBulan(r.bulanSelesai) + '</strong>' +
          '<span class="kecil redup">' + (g.mode === 'tanggal' ? 'Perlu menabung ' : 'Bila menabung ') + rp(r.setoranBulan) + ' tiap tanggal ' + g.hariSetor + '. ' +
            (g.kenaikan ? 'Target dihitung naik ' + teksNaik(g.kenaikan) + ' per tahun, jadi sekitar ' + rp(r.targetAkhir) + ' saat tercapai.' : 'Kenaikan harga tidak dihitung.') + '</span>' +
          (lebih ? ui.kotakInfo('Setoran ini melebihi ruang menabungmu (' + rp(Math.max(0, rg.ruang)) + ' per bulan). Kurangi pengeluaran, atau mundurkan tanggalnya lewat Ubah rencana.', 'emas', 'peringatan') : '') + '</section>';
      } else {
        html += ui.kotakInfo(r.tanpaSetoran ? 'Setoran per bulan belum diisi. Isi lewat Ubah rencana supaya perkiraannya muncul.' : 'Dengan setoran ini, target butuh lebih dari 50 tahun. Naikkan setoran lewat Ubah rencana.', 'emas', 'peringatan');
      }
      var tunda = BP.setoranTertunda().filter(function (k) { return k.tujuan.id === g.id; })[0];
      if (tunda) {
        html += '<div class="kotak-info emas">' + ikon('bendera', 20) + '<div class="tumpuk-8"><span>Setoran ' + H.namaBulanSaja(tunda.bulan) + ' ' + rp(tunda.nominal) + ' jatuh tanggal ' + H.formatTanggal(tunda.tanggal, 'pendek') + '. Catat setelah uangnya dipindahkan.</span>' +
          '<div class="baris" style="flex-wrap:wrap"><a class="tombol tombol-kecil tombol-primer" href="#/pindah?tujuan=' + enc(g.id) + '">Catat setoran</a>' +
          '<button type="button" class="tombol tombol-kecil tombol-garis" data-aksi="lewati-setoran"' + a + '>Lewati bulan ini</button></div></div></div>';
      }
    } else {
      var tgl = g.selesai ? H.formatTanggal(g.selesai, 'sedang') : '';
      html += '<div class="kotak-info">' + ikon(g.status === 'tercapai' ? 'centang' : 'info', 20) + '<div class="tumpuk-8"><span>' +
        (g.status === 'tercapai' ? 'Ditandai tercapai ' + tgl + '. ' + (wOk ? 'Saldo ' + esc(w.nama) + ' tidak berubah. Saat uangnya dipakai, catat pengeluarannya dari dompet ini.' : '')
          : 'Dibatalkan ' + tgl + '. ' + (wOk ? 'Saldo ' + rp(saldo[w.id] || 0) + ' tetap di ' + esc(w.nama) + '.' : '')) + '</span>' +
        '<button type="button" class="tombol tombol-kecil tombol-garis" data-aksi="aktifkan-tujuan"' + a + ' style="align-self:flex-start">Aktifkan lagi</button></div></div>';
    }
    html += '<section class="tumpuk-8"><div class="judul-bagian"><h2>Rencana</h2></div><div class="kartu-daftar">' +
      barisInfo('Disimpan di', wOk ? '<a href="' + hrefDompet(w.id) + '">' + esc(w.nama) + '</a>' : 'Belum ada dompet') +
      barisInfo('Setoran rutin', r.setoranBulan && !r.lewat ? rp(r.setoranBulan) + '/bulan, <span class="utuh">tiap tanggal ' + g.hariSetor + '</span>' : '-') +
      barisInfo('Kenaikan harga', g.kenaikan ? teksNaik(g.kenaikan) + ' per tahun' : 'Tidak dihitung') +
      (target !== g.target ? barisInfo('Target semula', rp(g.target) + ' (' + H.namaBulan(g.targetSejak.slice(0, 7)) + ')') : '') +
      (berjalan ? '<a class="baris-menu" href="#/tujuan/ubah?id=' + enc(g.id) + '"><span class="teks"><span class="judul primer">Ubah rencana</span></span>' + ikon('kanan', 20) + '</a>' : '') +
      '</div></section>';
    if (berjalan) {
      var henti = BP.dompetPenghenti(g);
      html += '<div class="kartu-daftar"><div class="baris-menu"><span class="ikon-bulat">' + ikon('ulang', 20) + '</span>' +
        '<span class="teks"><label class="judul" for="sakelarOtomatis">Setor otomatis (Auto Catat)</label><span class="ket">' +
          esc(henti ? 'Berhenti karena ' + henti.nama + (henti.dihapus ? ' dihapus' : ' diarsipkan') + '. Pilih dompet lain lewat Ubah rencana' + (henti.dihapus ? '.' : ', atau pulihkan dompetnya.')
            : g.otomatis && g.dariDompetId ? 'Tiap tanggal ' + g.hariSetor + ', pindah dari ' + BP.namaDompet(g.dariDompetId) : 'Nyalakan supaya diingatkan tiap tanggal ' + g.hariSetor) + '</span></span>' +
        '<label class="sakelar"><input type="checkbox" role="switch" id="sakelarOtomatis"' + (g.otomatis ? ' checked' : '') + ' data-ganti="otomatis-tujuan"' + a + '><span></span></label></div></div>';
    }
    var akt = wOk ? BP.aktivitas({ dompetId: w.id }) : [];
    var baris = akt.slice(0, 30).map(function (x) { return ui.barisAktivitas(x, { dompetId: w.id, tujuan: false }); }).join('') + (wOk && w.saldoAwal ? barisSaldoAwal(w) : '');
    html += '<section class="tumpuk-8"><div class="judul-bagian"><h2>Riwayat setoran</h2></div>' +
      (baris ? '<div class="kartu-daftar">' + baris + '</div>' : '<div class="kartu kecil redup">' + (wOk ? 'Belum ada setoran.' : berjalan ? 'Pilih dompet penyimpanan lewat Ubah rencana supaya setorannya tercatat.' : 'Tujuan ini tidak ditautkan ke dompet, jadi riwayat setorannya tidak ada.') + '</div>') + '</section>' +
      (berjalan ? ui.kotakInfo('Uang tetap di rekeningmu. Setoran dicatat sebagai pindah dari dompet buku kas ke ' + (wOk ? esc(w.nama) : 'dompet tujuan') + ', jadi tidak perlu dicatat dua kali.') : '');
    if (berjalan && wOk && !w.arsip) html += '<a class="tombol tombol-primer tombol-penuh" href="#/pindah?tujuan=' + enc(g.id) + '">' + ikon('tambah', 20) + 'Setor sekarang</a>';
    html += '</div>';
    return {
      judul: g.nama, kembali: '#/tujuan', nav: 'lainnya m-tujuan', html: html,
      aksiAtas: '<button type="button" class="tombol-ikon" data-aksi="kelola-tujuan"' + a + ' aria-haspopup="dialog" aria-label="Kelola tujuan ' + esc(g.nama) + '">' + ikon('titikTiga', 22) + '</button>'
    };
  };

  BP.saatGanti['otomatis-tujuan'] = function (el) {
    var g = BP.cariTujuan(el.getAttribute('data-id'));
    if (!g) return;
    if (el.checked) {
      if (!BP.dompetBisaDipakai(g.dariDompetId) || g.dariDompetId === g.dompetId) {
        var c = BP.dompetAktif().filter(function (w) { return w.bukuKas && w.id !== g.dompetId; })[0];
        if (!c) { el.checked = false; BP.toast('Tambah dompet buku kas dulu sebagai asal setoran.'); return; }
        g.dariDompetId = c.id;
      }
      g.otomatis = true;
    } else g.otomatis = false;
    BP.simpan();
    BP.toast(!g.otomatis ? 'Setor otomatis dimatikan' : d().pengaturan.autoCatat ? 'Diingatkan tiap tanggal ' + g.hariSetor : 'Setor otomatis menyala. Nyalakan Auto Catat di Pengaturan supaya pengingatnya muncul.');
    BP.renderUlang();
    fokusUlang('#sakelarOtomatis');
  };

  aksi['lewati-setoran'] = function (el) {
    var g = BP.cariTujuan(el.getAttribute('data-id'));
    if (!g) return;
    var b = BP.bulanIni();
    if (g.dilewati.indexOf(b) < 0) g.dilewati.push(b);
    BP.simpan();
    BP.toast('Setoran ' + H.namaBulanSaja(b) + ' dilewati. Perkiraan tanggal tercapai dihitung ulang.');
    BP.renderUlang();
  };

  /* ================= F-18 s.d. F-23 · Kelola tujuan ================= */

  aksi['kelola-tujuan'] = function (el) {
    var g = BP.cariTujuan(el.getAttribute('data-id'));
    if (!g) return;
    var a = atrId(g.id);
    var menu = g.status === 'berjalan'
      ? ui.barisMenu({ aksi: 'ubah-tujuan', ikon: 'pensil', judul: 'Ubah tujuan', ket: 'Target, tanggal, atau setoran. Perkiraan dihitung ulang.', atribut: a }) +
        ui.barisMenu({ aksi: 'minta-tercapai', ikon: 'centang', judul: 'Tandai tercapai', ket: 'Pindah ke bagian Selesai dengan tanda centang.', atribut: a }) +
        ui.barisMenu({ aksi: 'minta-batal-tujuan', ikon: 'tutup', warna: 'merah', judul: 'Batalkan tujuan', ket: 'Setoran otomatis berhenti. Saldo dompet tidak hilang.', atribut: a })
      : ui.barisMenu({ aksi: 'aktifkan-tujuan', ikon: 'ulang', judul: 'Aktifkan lagi', ket: 'Kembali ke daftar tujuan pribadi.', atribut: a }) +
        ui.barisMenu({ aksi: 'minta-hapus-tujuan', ikon: 'sampah', warna: 'merah', judul: 'Hapus dari daftar', ket: 'Dompet dan riwayat setorannya tetap ada.', atribut: a });
    BP.lembar({ judul: g.nama, isi: '<div class="menu-lembar">' + menu + '</div><button type="button" class="tombol tombol-garis tombol-penuh" data-aksi="tutup-lembar">Batal</button>' });
  };

  aksi['ubah-tujuan'] = function (el) { BP.ke('#/tujuan/ubah?id=' + enc(el.getAttribute('data-id'))); };

  // F-20 · Tandai tercapai
  aksi['minta-tercapai'] = function (el) {
    var g = BP.cariTujuan(el.getAttribute('data-id'));
    if (!g || g.status !== 'berjalan') return;
    var t = BP.terkumpulTujuan(g), target = BP.targetKini(g), w = BP.cariDompet(g.dompetId), wOk = w && !w.dihapus;
    BP.isiLembar({
      judul: 'Tandai ' + g.nama + ' tercapai?',
      isi: '<p class="redup">Terkumpul ' + rp(t) + ' dari ' + rp(target) + '.' + (t < target ? ' Kamu tetap bisa menandainya tercapai, misalnya kalau sisanya dibayar dengan cara lain.' : '') + '</p>' +
        ui.kotakInfo('Saldo ' + (wOk ? esc(w.nama) : 'dompetnya') + ' tidak berubah' + (g.otomatis ? ' dan setoran otomatis berhenti' : '') + '. Saat uangnya dipakai, catat pengeluarannya dari dompet ini.') +
        '<div class="aksi-dua"><button type="button" class="tombol tombol-garis" data-aksi="tutup-lembar">Batal</button>' +
        '<button type="button" class="tombol tombol-primer" data-aksi="tandai-tercapai"' + atrId(g.id) + '>Tandai tercapai</button></div>'
    });
  };

  // Mencatat jumlah terkumpul dan targetnya pada hari itu, jadi kenaikan harga sesudahnya tidak ikut dihitung.
  function selesaikanTujuan(g, status) {
    g.terkumpulSelesai = BP.terkumpulTujuan(g);
    g.target = BP.targetKini(g);
    g.targetSejak = g.selesai = BP.hariIni();
    g.status = status;
    g.otomatis = false;
  }

  aksi['tandai-tercapai'] = function (el) {
    var g = BP.cariTujuan(el.getAttribute('data-id'));
    if (!g || g.status !== 'berjalan') { BP.tutupLapisan(); return; }
    selesaikanTujuan(g, 'tercapai');
    BP.simpan();
    BP.tutupLapisan(function () { BP.toast('Alhamdulillah, ' + g.nama + ' tercapai', 'centang'); BP.renderUlang(); });
  };

  // F-21 · Batalkan tujuan
  aksi['minta-batal-tujuan'] = function (el) {
    var g = BP.cariTujuan(el.getAttribute('data-id'));
    if (!g || g.status !== 'berjalan') return;
    var w = BP.cariDompet(g.dompetId), s = w && !w.dihapus ? BP.saldoDompet()[w.id] : 0;
    var pilihan = s > 0 ? '<fieldset class="tumpuk-8"><legend class="label-kolom">Saldo ' + rp(s) + ' di ' + esc(w.nama) + '</legend>' +
      kartuPilihan('biarkan', 'Biarkan di dompet itu', 'Saldo tetap di ' + w.nama + ' dan masih dihitung di total.', true, 'nasibSaldo') +
      kartuPilihan('pindahkan', 'Pindahkan ke dompet lain', 'Sesudah ini langsung ke layar Pindah.', false, 'nasibSaldo') + '</fieldset>' : '';
    BP.isiLembar({
      judul: 'Batalkan tujuan ' + g.nama + '?',
      isi: '<p class="redup">Tujuan pindah ke bagian Selesai sebagai Dibatalkan' + (g.otomatis ? ', dan setoran otomatis tanggal ' + g.hariSetor + ' berhenti' : '') + '.</p>' + pilihan +
        '<div class="aksi-dua"><button type="button" class="tombol tombol-garis" data-aksi="tutup-lembar" data-fokus>Kembali</button>' +
        '<button type="button" class="tombol tombol-bahaya-isi" data-aksi="batalkan-tujuan"' + atrId(g.id) + '>Batalkan tujuan</button></div>'
    });
  };

  aksi['batalkan-tujuan'] = function (el) {
    var g = BP.cariTujuan(el.getAttribute('data-id'));
    if (!g || g.status !== 'berjalan') { BP.tutupLapisan(); return; }
    var pil = document.querySelector('#dialog input[name="nasibSaldo"]:checked');
    var w = BP.cariDompet(g.dompetId), s = w && !w.dihapus ? BP.saldoDompet()[w.id] : 0;
    selesaikanTujuan(g, 'batal');
    BP.simpan();
    if (pil && pil.value === 'pindahkan' && s > 0) {
      BP.toast('Tujuan ' + g.nama + ' dibatalkan. Sekarang pindahkan saldonya.');
      BP.ke('#/pindah?dari=' + enc(w.id) + '&nominal=' + s);
      return;
    }
    BP.tutupLapisan(function () { BP.toast('Tujuan ' + g.nama + ' dibatalkan'); BP.renderUlang(); });
  };

  aksi['aktifkan-tujuan'] = function (el) {
    var g = BP.cariTujuan(el.getAttribute('data-id'));
    if (!g || g.status === 'berjalan') return;
    // Satu dompet hanya untuk satu keperluan. Bila dompetnya sudah dipakai yang lain, tujuan ini perlu dompet baru.
    var pk = BP.pemakaianDompet(g.dompetId);
    if (pk) g.dompetId = null;
    g.status = 'berjalan';
    g.selesai = null;
    g.terkumpulSelesai = null;
    BP.simpan();
    BP.tutupLapisan(function () {
      BP.toast('Tujuan ' + g.nama + ' aktif lagi' + (pk ? '. Dompet lamanya sekarang dipakai untuk ' + (pk.jenis === 'tujuan' ? 'tujuan ' + pk.tujuan.nama : pk.jenis === 'pensiun' ? 'pensiun' : 'dana darurat') + ', jadi pilih dompet lain lewat Ubah rencana.' : ''));
      BP.renderUlang();
    });
  };

  aksi['minta-hapus-tujuan'] = function (el) {
    var g = BP.cariTujuan(el.getAttribute('data-id'));
    if (!g) return;
    BP.isiLembar({
      judul: 'Hapus ' + g.nama + ' dari daftar?',
      isi: '<p class="redup">Tujuan ini hilang dari bagian Selesai. Dompet dan riwayat pindahnya tetap ada.</p>' +
        '<div class="aksi-dua"><button type="button" class="tombol tombol-garis" data-aksi="tutup-lembar" data-fokus>Batal</button>' +
        '<button type="button" class="tombol tombol-bahaya-isi" data-aksi="hapus-tujuan"' + atrId(g.id) + '>Hapus</button></div>'
    });
  };

  aksi['hapus-tujuan'] = function (el) {
    var id = el.getAttribute('data-id'), g = BP.cariTujuan(id);
    if (!g) { BP.tutupLapisan(); return; }
    d().tujuan = d().tujuan.filter(function (x) { return x.id !== id; });
    d().pindah.forEach(function (p) { if (p.tujuanId === id) p.tujuanId = null; });
    BP.simpan();
    BP.tutupLapisan(function () { BP.toast(g.nama + ' dihapus dari daftar'); BP.kembali('#/tujuan'); });
  };
})();
