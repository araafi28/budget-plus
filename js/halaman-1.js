/*
 * Budget+ · layar bagian A dan B
 * Onboarding, Beranda, Pengingat, Catat, Riwayat, Ringkasan, Auto Catat,
 * Lainnya, Pengaturan, Profil, Kebijakan privasi, Sumber acuan, Premium.
 */
(function () {
  'use strict';

  var BP = window.BP, H = BP.H, PAR = BP.PAR, ikon = BP.ikon, ui = BP.ui, esc = BP.esc;
  var rp = H.formatRupiah;
  var hal = BP.halaman, aksi = BP.aksi, form = BP.form;
  BP.saatLangkah = BP.saatLangkah || {};

  function d() { return BP.data; }

  /* ================= Bantuan bersama ================= */

  BP.cariTrx = function (id) {
    if (!id) return null;
    return d().transaksi.filter(function (t) { return t.id === id; })[0] || null;
  };

  BP.urutTrx = function (a, b) {
    if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? 1 : -1;
    return (b.dibuat || 0) - (a.dibuat || 0);
  };

  // Menampilkan pesan galat di formulir. Mengembalikan false agar bisa ditulis "return galat(...)".
  BP.galat = function (f, pesan, el) {
    var g = f.querySelector('.galat');
    if (g) g.textContent = pesan || '';
    f.querySelectorAll('[aria-invalid="true"]').forEach(function (x) { x.removeAttribute('aria-invalid'); });
    if (el) {
      void f.offsetWidth; // supaya kartu nominal bergoyang lagi pada ketukan Simpan berikutnya
      el.setAttribute('aria-invalid', 'true');
      try { el.focus(); } catch (e) { /* abaikan */ }
    }
    return false;
  };
  var galat = BP.galat;

  BP.bersihAngka = function (el, maks) {
    var v = el.value.replace(/\D/g, '').slice(0, maks || 3);
    if (v !== el.value) el.value = v;
    return v === '' ? null : Number(v);
  };
  BP.saatKetik.angka = function (el) { BP.bersihAngka(el, Number(el.getAttribute('maxlength')) || 3); };

  BP.nilaiRadio = function (f, nama) {
    var el = f.querySelector('input[name="' + nama + '"]:checked');
    return el ? el.value : null;
  };

  // Dompet yang dipilih di formulir. Catatan lama boleh tetap di dompetnya walau dompet itu sudah diarsipkan atau dihapus.
  BP.dompetDariForm = function (f, nama, idLama) {
    var el = f.elements[nama || 'dompet'];
    var id = el ? el.value : '';
    if (id && (BP.dompetBisaDipakai(id) || (idLama && id === idLama && BP.cariDompet(id)))) return id;
    return null;
  };
  function labelDompet(jenis) { return jenis === 'masuk' ? 'Masuk ke' : 'Dari'; }
  BP.labelDompet = labelDompet;

  // Menghapus transaksi beserta tautannya (konfirmasi Auto Catat, alokasi, split bill, zakat).
  BP.hapusTrx = function (id) {
    var dt = d();
    dt.transaksi = dt.transaksi.filter(function (t) { return t.id !== id; });
    Object.keys(dt.konfirmasi).forEach(function (k) {
      // Jadwal bulan itu dianggap dilewati supaya tidak muncul lagi sebagai pengingat.
      if (dt.konfirmasi[k].trxId === id) dt.konfirmasi[k] = { status: 'dilewati', trxId: null };
    });
    dt.alokasi = dt.alokasi.filter(function (a) { return a.trxId !== id; });
    dt.splitBill.forEach(function (b) { if (b.trxId === id) b.trxId = null; });
    dt.zakat.riwayat.forEach(function (r) { if (r.trxId === id) r.trxId = null; });
  };

  BP.statusDanaDarurat = function () {
    var dt = d();
    // Hanya dompet buku kas: belanja dari dompet tabungan (misalnya membeli motor) bukan pengeluaran bulanan.
    var rata = H.rataPengeluaranBulanan(BP.trxBukuKas(), BP.hariIni());
    var manual = dt.danaDarurat.pengeluaranManual;
    var basis = manual || rata.nilai;
    var tg = H.targetDanaDarurat(basis, dt.profil.status);
    // Ditautkan ke dompet: terkumpul = saldo dompet itu. Belum ditautkan: catatan setor/tarik lama.
    var w = BP.cariDompet(dt.danaDarurat.dompetId);
    if (w && w.dihapus) w = null;
    var terkumpul = w ? Math.max(0, BP.saldoDompet()[w.id] || 0) : Math.max(0, H.totalDanaDarurat(dt.danaDarurat.setoran));
    return {
      rata: rata, manual: manual, basis: basis, target: tg, terkumpul: terkumpul, dompet: w,
      progresAwal: H.progres(terkumpul, tg.awal), progresPenuh: tg.penuh ? H.progres(terkumpul, tg.penuh) : null
    };
  };

  /* ================= Potongan tampilan tambahan ================= */

  ui.isianAngka = function (o) {
    var id = o.id || o.nama;
    return '<label class="kolom"><span>' + esc(o.label) + '</span><span class="isian-akhiran">' +
      '<input class="isian" name="' + o.nama + '" id="' + id + '" inputmode="numeric" autocomplete="off" maxlength="' + (o.maks || 3) + '"' +
      ' data-ubah="' + (o.ketik || 'angka') + '" value="' + (o.nilai == null ? '' : esc(o.nilai)) + '"' +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      (o.bantuan ? ' aria-describedby="' + id + '-bantu"' : '') + '><b>' + esc(o.akhiran || '') + '</b></span>' +
      (o.bantuan ? '<span class="bantuan" id="' + id + '-bantu">' + o.bantuan + '</span>' : '') + '</label>';
  };

  ui.radioSegmen = function (nama, pilihan, nilai, ganti) {
    return pilihan.map(function (p) {
      return '<label><input type="radio" name="' + nama + '" value="' + p[0] + '"' + (p[0] === nilai ? ' checked' : '') +
        (ganti ? ' data-ganti="' + ganti + '"' : '') + '>' + esc(p[1]) + '</label>';
    }).join('');
  };

  ui.stepper = function (nama, nilai, min, maks, satuan, labelId) {
    return '<div class="baris"><div class="stepper" role="group" aria-labelledby="' + labelId + '">' +
      '<button type="button" data-aksi="langkah" data-untuk="' + nama + '" data-arah="-1" aria-label="Kurangi"' + (nilai <= min ? ' disabled' : '') + '>' + ikon('kurang', 20) + '</button>' +
      '<output id="out-' + nama + '" aria-live="polite">' + nilai + '</output>' +
      '<button type="button" data-aksi="langkah" data-untuk="' + nama + '" data-arah="1" aria-label="Tambah"' + (nilai >= maks ? ' disabled' : '') + '>' + ikon('tambah', 20) + '</button></div>' +
      '<span class="redup">' + esc(satuan) + '</span>' +
      '<input type="hidden" name="' + nama + '" value="' + nilai + '" data-min="' + min + '" data-maks="' + maks + '"></div>';
  };

  aksi.langkah = function (el) {
    var wadah = el.closest('form') || document;
    var nama = el.getAttribute('data-untuk');
    var inp = wadah.querySelector('input[name="' + nama + '"]');
    if (!inp) return;
    var min = Number(inp.getAttribute('data-min')), maks = Number(inp.getAttribute('data-maks'));
    var v = Math.min(maks, Math.max(min, (Number(inp.value) || min) + Number(el.getAttribute('data-arah'))));
    inp.value = v;
    var out = wadah.querySelector('#out-' + nama);
    if (out) out.textContent = v;
    var tombol = el.parentNode.querySelectorAll('button');
    tombol[0].disabled = v <= min;
    tombol[1].disabled = v >= maks;
    if (el.disabled) (el === tombol[0] ? tombol[1] : tombol[0]).focus();
    if (BP.saatLangkah[nama]) BP.saatLangkah[nama](v, inp);
  };

  // berpanah: di halaman Pengingat tiap kartu diberi panah supaya jelas bisa dibuka.
  ui.kartuPengingat = function (p, berpanah) {
    return '<a class="kartu-pengingat ' + (p.warna || '') + (berpanah === true ? ' berpanah' : '') + '" href="' + p.href + '">' +
      '<span class="label">' + ikon(p.ikon, 16) + esc(p.label) + '</span>' +
      '<span class="judul">' + esc(p.judul) + '</span><span class="ket">' + esc(p.ket) + '</span>' + (berpanah === true ? ikon('kanan', 18) : '') + '</a>';
  };

  function poin(namaIkon, judul, ket, warna) {
    return '<div class="poin"><span class="ikon-kotak ' + (warna || '') + '">' + ikon(namaIkon, 22) + '</span>' +
      '<div class="tumpuk-4"><strong>' + esc(judul) + '</strong><span class="redup">' + esc(ket) + '</span></div></div>';
  }
  ui.poin = poin;

  ui.tidakDitemukan = function (judul, ket, href, teksTombol, nav) {
    return {
      judul: judul, kembali: href, nav: nav,
      html: ui.kosong('peringatan', judul, ket, '<a class="tombol tombol-primer" href="' + href + '">' + esc(teksTombol) + '</a>')
    };
  };

  /* ================= A-01 s.d. A-03 · Onboarding ================= */

  function teksStatus(k) {
    var s = PAR.danaDarurat.status[k] || PAR.danaDarurat.status.lajang;
    return 'Target dana darurat kamu: ' + s.teks + '.';
  }

  function formProfil(p) {
    var st = PAR.danaDarurat.status;
    return '<p class="redup">Profil dipakai untuk menghitung target dana darurat, simulasi pensiun, dan zakat fitrah. Bisa diubah kapan saja.</p>' +
      '<label class="kolom"><span>Nama panggilan</span><input class="isian" name="nama" maxlength="40" autocomplete="nickname" placeholder="Contoh: Rafa" value="' + esc(p.nama) + '"></label>' +
      '<div class="kisi-2">' +
        ui.isianAngka({ label: 'Usia', nama: 'usia', nilai: p.usia, akhiran: 'tahun', placeholder: '22' }) +
        ui.isianAngka({ label: 'Rencana usia pensiun', nama: 'usiaPensiun', nilai: p.usiaPensiun, akhiran: 'tahun' }) +
      '</div>' +
      '<fieldset><legend>Status</legend><div class="pilihan-kartu">' + Object.keys(st).map(function (k) {
        return '<label><input type="radio" name="status" value="' + k + '"' + (p.status === k ? ' checked' : '') + ' data-ganti="status-profil"><span>' + esc(st[k].label) + '</span></label>';
      }).join('') + '</div><p class="bantuan" id="bantuStatus" style="margin-top:8px">' + teksStatus(p.status) + '</p></fieldset>' +
      '<div class="kolom"><span class="label-kolom" id="labelAnggota">Jumlah anggota keluarga</span>' +
        ui.stepper('anggota', p.anggotaKeluarga || 1, 1, 50, 'orang', 'labelAnggota') +
        '<span class="bantuan">Dipakai untuk zakat fitrah (' + rp(PAR.zakat.fitrahPerJiwa) + ' per jiwa).</span></div>';
  }

  BP.saatGanti['status-profil'] = function (el) {
    var b = document.getElementById('bantuStatus');
    if (b) b.textContent = teksStatus(el.value);
  };

  function bacaProfil(f) {
    galat(f, '');
    var p = {};
    p.nama = f.elements.nama.value.trim().slice(0, 40);
    var usiaT = f.elements.usia.value.trim(), pensT = f.elements.usiaPensiun.value.trim();
    p.usia = usiaT === '' ? null : Number(usiaT);
    if (p.usia != null && (p.usia < 10 || p.usia > 100)) return galat(f, 'Usia harus antara 10 dan 100 tahun.', f.elements.usia);
    p.usiaPensiun = pensT === '' ? PAR.pensiun.usiaPensiunBawaan : Number(pensT);
    if (p.usiaPensiun < 30 || p.usiaPensiun > 100) return galat(f, 'Rencana usia pensiun harus antara 30 dan 100 tahun.', f.elements.usiaPensiun);
    if (p.usia != null && p.usiaPensiun <= p.usia) return galat(f, 'Rencana usia pensiun harus lebih besar dari usia sekarang.', f.elements.usiaPensiun);
    p.status = BP.nilaiRadio(f, 'status') || 'lajang';
    p.anggotaKeluarga = Math.max(1, Math.min(50, Number(f.elements.anggota.value) || 1));
    return p;
  }

  hal.awal = function (q) {
    if (d().profil.selesai) return { alihkan: '#/beranda' };
    var l = q.l === '2' ? 2 : q.l === '3' ? 3 : 1;
    if (l === 3 && !d().pengaturan.pahamData) l = 2;
    var html;
    if (l === 1) {
      html = '<div class="awal">' +
        '<div class="tumpuk-16 tengah" style="align-items:center"><img class="logo logo-besar" src="ikon/hilal.svg" width="88" height="88" alt="">' +
          '<div class="tumpuk-4"><h1 style="font-size:28px;line-height:36px">Budget+</h1><p class="tebal primer">Catat, olah, ingatkan.</p></div>' +
          '<p class="redup">Pencatat keuangan pribadi berbasis syariah, dari catatan harian sampai zakat dan dana darurat.</p></div>' +
        '<div class="kartu tumpuk-16">' +
          poin('catat', 'Catat tanpa ribet', 'Catat pemasukan dan pengeluaran, atau jadwalkan gaji dan cicilan lewat Auto Catat.') +
          poin('budget', 'Alokasi dan dana darurat', 'Dapatkan usulan pembagian pendapatan dan target dana darurat sesuai profilmu.') +
          poin('zakat', 'Zakat tidak terlewat', 'Hitung zakat penghasilan, simpanan, dan fitrah, lalu dapatkan pengingatnya.', 'emas') +
        '</div>' +
        '<div class="tumpuk"><a class="tombol tombol-primer tombol-penuh" href="#/awal?l=2">Mulai</a>' +
          '<p class="catatan-kaki">Gratis, tanpa akun, tanpa iklan.</p>' +
          '<button type="button" class="tautan" data-aksi="pulihkan" style="align-self:center">Sudah punya cadangan? Pulihkan data</button></div>' +
        '</div>';
      return { judul: 'Selamat datang', html: html, tanpaNav: true, layarPenuh: true };
    }
    if (l === 2) {
      html = '<div class="awal" style="padding-top:8px">' +
        '<div class="tumpuk-8"><h2 style="font-size:22px;line-height:30px">Data keuanganmu tetap di perangkatmu</h2><p class="redup">Sebelum mulai, pahami tiga hal ini.</p></div>' +
        '<div class="kartu tumpuk-16">' +
          poin('gembok', 'Tersimpan di perangkat ini', 'Catatan hanya disimpan di browser perangkat ini dan tidak dikirim ke server mana pun.') +
          poin('perisai', 'Tidak pernah meminta data rahasia', 'Budget+ tidak pernah meminta nomor rekening, PIN, kata sandi, atau OTP.') +
          poin('info', 'Hanya mencatat dan mengingatkan', 'Budget+ tidak memproses transaksi dan tidak menyimpan dana. Kamu tetap bertransaksi lewat bank atau aplikasi pilihanmu.') +
        '</div>' +
        ui.kotakInfo('Data bisa hilang bila data browser dihapus. Cadangkan secara berkala lewat Pengaturan.', 'peringatan') +
        '<div class="tumpuk"><button type="button" class="tombol tombol-primer tombol-penuh" data-aksi="paham">Saya mengerti</button>' +
          '<a class="tombol tombol-lembut tombol-penuh" href="#/privasi">Baca kebijakan privasi</a></div>' +
        '</div>';
      return { judul: 'Sebelum mulai', kembali: '#/awal?l=1', html: html, tanpaNav: true, layarPenuh: true };
    }
    html = '<div class="awal" style="padding-top:8px"><form class="tumpuk-16" data-form="profil-awal" novalidate>' + formProfil(d().profil) +
      '<p class="galat" role="alert"></p>' +
      '<button class="tombol tombol-primer tombol-penuh" type="submit">Simpan profil</button>' +
      '<p class="catatan-kaki">Tanpa akun dan kata sandi. Profil tersimpan di perangkat ini.</p></form>' +
      '<div class="kartu tumpuk-8"><strong>Ingin melihat-lihat dulu?</strong>' +
        '<p class="kecil redup">Isi aplikasi dengan contoh catatan setahun milik Rafa (22 tahun, lajang, gaji Rp8.000.000). Data contoh bisa dihapus kapan saja.</p>' +
        '<button type="button" class="tombol tombol-garis tombol-penuh" data-aksi="pakai-contoh">Coba dulu dengan data contoh</button></div>' +
      '</div>';
    return { judul: 'Profil kamu', kembali: '#/awal?l=2', html: html, tanpaNav: true, layarPenuh: true };
  };

  aksi.paham = function () {
    d().pengaturan.pahamData = true;
    BP.simpan();
    BP.ke('#/awal?l=3');
  };

  form['profil-awal'] = function (f) {
    var p = bacaProfil(f);
    if (!p) return false;
    Object.assign(d().profil, p);
    d().profil.selesai = true;
    d().pengaturan.pahamData = true;
    BP.simpan();
    BP.toast('Profil tersimpan. Selamat datang' + (p.nama ? ', ' + p.nama : '') + '!');
    BP.ganti('#/beranda');
  };

  function muatContoh() {
    var tema = d().pengaturan.tema;
    drafCatat = null;
    BP.isiContoh();
    d().pengaturan.tema = tema;
    BP.simpan();
    BP.terapkanTema();
    BP.toast('Data contoh dimuat. Hapus kapan saja lewat Beranda atau Pengaturan.');
    BP.ganti('#/beranda');
  }
  aksi['pakai-contoh'] = function () {
    if (!d().profil.selesai) { muatContoh(); return; }
    BP.tanya(d().pengaturan.contoh ? {
      judul: 'Muat ulang data contoh?',
      isi: 'Catatan Rafa disusun ulang untuk setahun terakhir sampai hari ini. Yang kamu tambahkan atau ubah selama memakai data contoh ikut hilang.',
      ya: 'Muat ulang', bahaya: true
    } : {
      judul: 'Ganti dengan data contoh?',
      isi: 'Profil, dompet, tujuan, jadwal, dan catatan yang sudah kamu isi diganti data milik Rafa. Cadangkan dulu bila ingin menyimpannya.',
      ya: 'Isi data contoh', bahaya: true
    }).then(function (ok) { if (ok) muatContoh(); });
  };

  aksi.pulihkan = function () {
    var inp = document.getElementById('berkasPulih');
    if (inp) inp.click();
  };

  BP.saatGanti['berkas-pulih'] = function (el) {
    var berkas = el.files && el.files[0];
    if (!berkas) return;
    if (berkas.size > 20 * 1024 * 1024) { el.value = ''; BP.toast('Berkas terlalu besar untuk cadangan Budget+.'); return; }
    var r = new FileReader();
    r.onload = function () {
      el.value = '';
      var h = BP.bacaCadangan(String(r.result));
      if (!h.ok) { BP.toast(h.pesan); return; }
      var terapkan = function () {
        var lama = BP.data;
        BP.data = h.data;
        if (!BP.simpan(true)) {
          // Data lama di penyimpanan belum tersentuh, jadi yang di memori dikembalikan juga.
          BP.data = lama;
          BP.simpan(true);
          BP.toast('Cadangan belum dipulihkan: penyimpanan browser penuh atau diblokir. Data yang sekarang tetap ada.');
          return;
        }
        drafCatat = null;
        BP.terapkanTema();
        BP.toast('Data berhasil dipulihkan: ' + h.data.transaksi.length + ' transaksi.');
        BP.ganti('#/beranda');
      };
      var adaData = d().transaksi.length > 0 || d().profil.selesai;
      if (!adaData) { terapkan(); return; }
      var waktu = h.diekspor ? new Date(h.diekspor) : null;
      var tgl = waktu && !isNaN(waktu.getTime()) ? ', dibuat ' + H.formatTanggal(H.keISO(waktu), 'sedang') : '';
      BP.tanya({
        judul: 'Ganti data dengan cadangan?',
        isi: 'Cadangan berisi ' + h.data.transaksi.length + ' transaksi' + esc(tgl) + '. Data yang ada di perangkat ini sekarang akan diganti.',
        ya: 'Pulihkan', bahaya: true
      }).then(function (ok) { if (ok) terapkan(); });
    };
    r.onerror = function () { el.value = ''; BP.toast('Berkas gagal dibaca. Coba pilih ulang.'); };
    r.readAsText(berkas);
  };

  /* ================= A-04 · Beranda ================= */

  var sembunyiSaldo = false;

  function nilaiTersembunyi(teks) { return sembunyiSaldo ? 'Rp•••••' : teks; }
  // Untuk potongan HTML yang memuat nominal di tengah kalimat (pengingat dan transaksi terakhir).
  function samarkan(html) { return sembunyiSaldo ? html.replace(/Rp\d[\d.]*/g, 'Rp•••••') : html; }

  hal.beranda = function () {
    var dt = d(), kini = BP.hariIni(), bIni = kini.slice(0, 7);
    // Saldo dan arus bulan ini hanya dari dompet buku kas (Kartu Logika F). Dompet di luar buku kas masuk "Total semua dompet".
    var rw = BP.ringkasDompet(), trxBk = BP.trxBukuKas();
    var saldo = rw.bukuKas;
    var rb = H.ringkasBulan(trxBk, bIni);
    var masukBulan = trxBk.filter(function (t) { return t.jenis === 'masuk' && t.tanggal.slice(0, 7) === bIni; });
    var ketMasuk = !masukBulan.length ? 'Belum ada' : masukBulan.length === 1 ? (masukBulan[0].catatan || masukBulan[0].kategori) : masukBulan.length + ' catatan';
    var ketKeluar = rb.masuk > 0 ? H.formatPersen(Math.min(rb.keluar / rb.masuk, 9.99)) + ' dari pemasukan' : rb.keluar > 0 ? 'Belum ada pemasukan' : 'Belum ada';
    var adaLuar = rw.jumlahLuar > 0 || rw.luar !== 0;
    var peng = BP.pengingat();
    var nama = dt.profil.nama;
    var gelap = BP.temaEfektif() === 'gelap';

    var kepala = '<section class="kepala-beranda" aria-label="Saldo dan aksi cepat">' +
      '<div class="sapa"><div class="tumpuk-4"><h1>Assalamualaikum' + (nama ? ', ' + esc(nama) : '') + '</h1>' +
        '<p>' + H.formatTanggal(kini, 'panjang') + ' · ' + H.formatHijriah(kini) + '</p></div>' +
        '<div class="baris" style="gap:0">' +
          '<button type="button" class="tombol-ikon" data-aksi="ganti-tema" aria-label="' + (gelap ? 'Ganti ke mode terang' : 'Ganti ke mode gelap') + '">' + ikon('tema', 22) + '</button>' +
          '<a class="tombol-ikon" href="#/pengingat" aria-label="Pengingat (' + peng.length + ')">' + ikon('lonceng', 22) + (peng.length ? '<span class="titik-merah" aria-hidden="true"></span>' : '') + '</a>' +
        '</div></div>' +
      '<div class="kartu-saldo">' +
        '<div class="tumpuk-4">' +
          '<div class="baris-antara"><span class="label redup">Saldo buku kas</span>' +
            '<button type="button" class="tautan kecil" data-aksi="sembunyi-saldo" aria-pressed="' + sembunyiSaldo + '">' + (sembunyiSaldo ? 'Tampilkan' : 'Sembunyikan') + '</button></div>' +
          ui.besar(nilaiTersembunyi(rp(saldo)), '', '', sembunyiSaldo ? '' : ' data-hitung="' + saldo + '"') +
          (adaLuar ? '<a class="baris-total" href="#/dompet"><span>Total semua dompet</span><strong class="angka">' + nilaiTersembunyi(rp(rw.total)) + '</strong>' + ikon('kanan', 16) + '</a>' : '') +
        '</div>' +
        '<div class="kisi-2 arus-bulan">' +
          '<div class="tumpuk-4"><span class="kecil redup">Pemasukan ' + H.namaBulanSaja(bIni) + '</span><strong class="angka">' + nilaiTersembunyi(rp(rb.masuk)) + '</strong><span class="kecil redup potong">' + esc(ketMasuk) + '</span></div>' +
          '<div class="tumpuk-4"><span class="kecil redup">Pengeluaran ' + H.namaBulanSaja(bIni) + '</span><strong class="angka">' + nilaiTersembunyi(rp(rb.keluar)) + '</strong><span class="kecil redup potong">' + esc(ketKeluar) + '</span></div>' +
        '</div>' +
        '<div class="garis"></div>' +
        '<nav class="aksi-cepat" aria-label="Aksi cepat">' +
          '<a href="#/catat"><span class="ikon-kotak">' + ikon('catat', 24) + '</span>Catat</a>' +
          '<a href="#/pindah"><span class="ikon-kotak">' + ikon('pindah', 24) + '</span>Pindah</a>' +
          '<a href="#/ringkasan"><span class="ikon-kotak">' + ikon('grafik', 24) + '</span>Ringkasan</a>' +
          '<a href="#/pengaturan" data-aksi="cadangkan"><span class="ikon-kotak">' + ikon('unduh', 24) + '</span>Cadangkan</a>' +
        '</nav>' +
      '</div></section>';

    // Dompetmu: lima dompet aktif pertama, lalu kartu "Lihat semua" atau "Tambah dompet".
    var akt = BP.dompetAktif(), tampilW = akt.slice(0, 5), sisaW = akt.length - tampilW.length;
    var bagianDompet = '<section class="tumpuk-8" aria-labelledby="judulDompet">' +
      '<div class="judul-bagian"><h2 id="judulDompet">Dompetmu</h2><a class="tautan kecil" href="#/dompet">Lihat semua (' + akt.length + ')</a></div>' +
      '<div class="deret-dompet" data-tanpa-geser role="list">' +
        tampilW.map(function (w) { return '<div role="listitem">' + ui.kartuDompet(w, rw.saldo[w.id], { sembunyi: sembunyiSaldo }) + '</div>'; }).join('') +
        '<div role="listitem">' + (sisaW > 0
          ? '<a class="kartu-dompet lebih" href="#/dompet">' + ikon('kanan', 20) + '<span class="nama">Lihat semua</span><span class="ket">+' + sisaW + ' dompet</span></a>'
          : '<a class="kartu-dompet lebih" href="#/dompet/tambah">' + ikon('tambah', 20) + '<span class="nama">Tambah dompet</span><span class="ket">Rekening, e-wallet, tabungan</span></a>') +
        '</div></div></section>';

    var fitur = [
      ['#/auto-catat', 'ulang', 'Auto Catat', ''], ['#/budget?tab=arus-kas', 'grafik', 'Arus kas', ''],
      ['#/budget?tab=alokasi', 'budget', 'Alokasi', ''], ['#/tujuan', 'bendera', 'Tujuan', ''],
      ['#/zakat', 'zakat', 'Zakat', 'emas'], ['#/pensiun', 'celengan', 'Pensiun', ''],
      ['#/academy', 'buku', 'Academy', ''], ['#/split-bill', 'struk', 'Split bill', '']
    ];
    var kisi = '<nav class="kartu kisi-fitur" aria-label="Fitur">' + fitur.map(function (f) {
      return '<a href="' + f[0] + '"><span class="ikon-kotak ' + f[3] + '">' + ikon(f[1], 24) + '</span>' + f[2] + '</a>';
    }).join('') + '</nav>';

    // Contoh yang dimuat bulan lalu, atau dari versi sebelum contohnya setahun, belum punya pemasukan bulan ini: tawarkan yang baru.
    var contohBasi = !rb.masuk;
    var contoh = dt.pengaturan.contoh ? '<div class="kotak-info emas">' + ikon('info', 20) + '<div class="tumpuk-8"><span>Kamu sedang melihat <strong>data contoh</strong> milik Rafa' +
        (contohBasi ? ', tetapi pemasukan bulan ini belum ada, jadi sebagian halaman kosong. Muat ulang supaya terisi sampai hari ini.' : '. Hapus bila ingin mulai dengan catatanmu sendiri.') + '</span>' +
      '<div class="baris" style="flex-wrap:wrap">' + (contohBasi ? '<button type="button" class="tombol tombol-kecil tombol-garis" data-aksi="pakai-contoh">Muat ulang data contoh</button>' : '') +
        '<button type="button" class="tombol tombol-kecil tombol-garis" data-aksi="hapus-contoh">Mulai dengan data sendiri</button></div></div></div>' : '';

    var tampil = peng.slice(0, 6);
    var bagianPengingat = '<section class="tumpuk" aria-labelledby="judulPengingat">' +
      '<div class="judul-bagian"><h2 id="judulPengingat">Pengingat</h2>' + (peng.length ? '<a class="tautan kecil" href="#/pengingat">Lihat semua (' + peng.length + ')</a>' : '') + '</div>' +
      (tampil.length ?
        '<div class="karosel" id="karosel" role="list">' + tampil.map(function (p) { return '<div role="listitem">' + ui.kartuPengingat(p) + '</div>'; }).join('') + '</div>' +
        (tampil.length > 1 ? '<div class="penanda-karosel" aria-hidden="true">' + tampil.map(function (p, i) { return '<span' + (i === 0 ? ' class="aktif"' : '') + '></span>'; }).join('') + '</div>' : '')
        : '<div class="kartu baris"><span class="ikon-bulat">' + ikon('centang', 20) + '</span><div class="tumpuk-4"><strong>Semua beres</strong><span class="kecil redup">Tidak ada pengingat untuk saat ini.</span></div></div>') +
      '</section>';

    // Tujuan: dua yang paling cepat tercapai (tujuan pribadi dan dana darurat).
    var calon = BP.tujuanAktif().map(function (g) {
      var r = BP.rencanaTujuan(g, rw.saldo);
      return {
        judul: g.nama, href: '#/tujuan/detail?id=' + encodeURIComponent(g.id), progres: r.progres, terkumpul: r.terkumpul, target: r.target,
        urut: r.tercapai ? '0000-00' : r.lewat ? g.bulanTarget : r.n ? r.bulanSelesai : '9999-99',
        ket: r.tercapai ? 'Target terkumpul' : r.lewat ? 'Lewat dari target ' + H.namaBulan(g.bulanTarget) : r.n ? H.namaBulan(r.bulanSelesai) : r.tanpaSetoran ? 'Setoran belum diisi' : 'Lebih dari 50 tahun'
      };
    });
    var rdd = BP.rencanaDanaDarurat();
    if (rdd.status.basis > 0) {
      var rd = rdd.rencana;
      calon.push({
        judul: 'Dana darurat', href: '#/budget?tab=dana-darurat', progres: Math.min(1, rdd.status.progresAwal), terkumpul: rdd.status.terkumpul, target: rdd.status.target.awal,
        urut: rd.tercapai ? '0000-00' : rd.n ? rd.bulanSelesai : '9999-99',
        ket: rd.tercapai ? 'Target awal terkumpul' : rd.n ? H.namaBulan(rd.bulanSelesai) : 'Perkiraan muncul setelah ada pemasukan'
      });
    }
    calon.sort(function (a, b) { return a.urut < b.urut ? -1 : a.urut > b.urut ? 1 : b.progres - a.progres; });
    var bagianTujuan = '<section class="tumpuk-8" aria-labelledby="judulTujuan">' +
      '<div class="judul-bagian"><h2 id="judulTujuan">Tujuan</h2><a class="tautan kecil" href="#/tujuan">Lihat semua (' + (BP.tujuanAktif().length + 2) + ')</a></div>' +
      (calon.length ? '<div class="kartu-daftar">' + calon.slice(0, 2).map(function (x) {
        return '<a class="baris-tujuan" href="' + x.href + '"><span class="baris-antara"><strong>' + esc(x.judul) + '</strong><strong class="angka">' + H.formatPersenBatas(x.progres) + '</strong></span>' +
          ui.progres(x.progres, '', 'Progres ' + x.judul) +
          '<span class="kecil redup">' + (sembunyiSaldo ? '' : rp(x.terkumpul) + ' dari ' + rp(x.target) + ' · ') + esc(x.ket) + '</span></a>';
      }).join('') + '</div>'
        : '<a class="kartu kartu-tautan baris" href="#/tujuan/baru"><span class="ikon-bulat">' + ikon('bendera', 20) + '</span>' +
          '<div class="isi-penuh tumpuk-4"><strong>Buat tujuan pertamamu</strong><span class="kecil redup">Motor, liburan, atau biaya kuliah. Budget+ menghitung setoran per bulan dan kapan tercapai.</span></div>' + ikon('kanan', 20) + '</a>') +
      '</section>';

    // Transaksi terakhir di buku kas, termasuk uang yang disisihkan ke atau diambil dari dompet di luar buku kas.
    var peta = BP.petaBukuKas();
    var terakhir = BP.aktivitas({ bukuKas: true }).slice(0, 5);
    var adaLain = !terakhir.length && (dt.transaksi.length || dt.pindah.length);
    var bagianTrx = '<section class="tumpuk-8" aria-labelledby="judulTerakhir">' +
      '<div class="judul-bagian"><h2 id="judulTerakhir">Transaksi terakhir</h2>' + (terakhir.length ? '<a class="tautan kecil" href="#/riwayat">Lihat semua</a>' : '') + '</div>' +
      (terakhir.length ? '<div class="kartu-daftar">' + terakhir.map(function (x) { return ui.barisAktivitas(x, { peta: peta }); }).join('') + '</div>' :
        adaLain ? '<div class="kartu">' + ui.kosong('dompet', 'Belum ada catatan di dompet buku kas', 'Catatanmu ada di dompet di luar buku kas. Lihat riwayatnya di halaman dompet masing-masing.',
          '<a class="tombol tombol-garis" href="#/dompet">Lihat dompet</a>') + '</div> ' :
        '<div class="kartu">' + ui.kosong('catat', 'Belum ada catatan', 'Mulai dengan mencatat pemasukan atau pengeluaran pertamamu. Gaji dan tagihan rutin bisa dijadwalkan lewat Auto Catat.',
          '<div class="baris" style="flex-wrap:wrap;justify-content:center"><a class="tombol tombol-primer" href="#/catat">Catat transaksi</a><a class="tombol tombol-garis" href="#/auto-catat/jadwal">Atur Auto Catat</a></div>') + '</div>') +
      '</section>';

    var html = '<div class="dua-kolom">' +
      '<div class="tumpuk-16">' + kepala + contoh + bagianDompet + kisi + BP.cuplikanTren() + '</div>' +
      '<div class="tumpuk-16">' + samarkan(bagianPengingat) + bagianTujuan + samarkan(bagianTrx) + '</div>' +
      '</div>';

    return {
      judul: 'Beranda', nav: 'beranda m-beranda', html: html,
      setelah: function (main) {
        var kar = main.querySelector('#karosel');
        var titik = main.querySelectorAll('.penanda-karosel span');
        if (!kar || !titik.length) return;
        kar.addEventListener('scroll', function () {
          var anak = kar.children[0];
          var lebar = anak ? anak.getBoundingClientRect().width + 12 : 1;
          var i = Math.min(titik.length - 1, Math.max(0, Math.round(kar.scrollLeft / lebar)));
          titik.forEach(function (s, j) { s.classList.toggle('aktif', j === i); });
        }, { passive: true });
      }
    };
  };

  aksi['ganti-tema'] = function (el, e) {
    var baru = BP.temaEfektif() === 'gelap' ? 'terang' : 'gelap';
    var diSamping = !!(el && el.closest && el.closest('.samping'));
    BP.gantiTema(baru, BP.titikDari(el, e), function () {
      // Tombol di Beranda dibuat ulang saat render, jadi fokus dikembalikan ke tombol yang baru.
      var t = document.querySelector(diSamping ? '.samping [data-aksi="ganti-tema"]' : 'main [data-aksi="ganti-tema"]');
      if (t) { try { t.focus({ preventScroll: true }); } catch (x) { t.focus(); } }
      BP.toast(baru === 'gelap' ? 'Mode gelap aktif' : 'Mode terang aktif', 'tema');
    });
  };

  aksi['sembunyi-saldo'] = function () {
    sembunyiSaldo = !sembunyiSaldo;
    BP.renderUlang();
    var t = document.querySelector('[data-aksi="sembunyi-saldo"]');
    if (t) t.focus();
  };

  aksi.cadangkan = function () {
    if (window.BP_PRATINJAU) {
      BP.toast('Pratinjau ini tidak bisa mengunduh berkas. Cadangkan dari Budget+ yang dibuka lewat alamatnya sendiri.', 'info');
      return;
    }
    try {
      BP.buatCadangan();
      BP.toast('Cadangan diunduh: budgetplus-cadangan-' + BP.hariIni() + '.json');
    } catch (e) {
      BP.toast('Cadangan gagal dibuat: ' + (e && e.message ? e.message : 'galat tidak dikenal'));
    }
    // Halaman lain tidak menampilkan tanggal cadangan, jadi dibiarkan supaya isian formulirnya tidak hilang.
    if (['beranda', 'pengaturan', 'pengingat'].indexOf(BP.parseHash().path) >= 0) BP.renderUlang();
  };

  aksi['hapus-contoh'] = function () {
    BP.tanya({
      judul: 'Hapus data contoh?',
      isi: 'Semua catatan milik Rafa dihapus, termasuk yang kamu tambahkan sendiri selama memakai data contoh. Setelah itu kamu mengisi profilmu sendiri.',
      ya: 'Hapus data contoh', bahaya: true
    }).then(function (ok) {
      if (!ok) return;
      var tema = d().pengaturan.tema;
      drafCatat = null;
      BP.data = BP.dataAwal();
      d().pengaturan.pahamData = true;
      d().pengaturan.tema = tema;
      BP.simpan();
      BP.toast('Data contoh dihapus.');
      BP.ganti('#/awal?l=3');
    });
  };

  hal.pengingat = function () {
    var p = BP.pengingat();
    return {
      judul: 'Pengingat', kembali: '#/beranda', nav: 'beranda m-beranda',
      html: '<div class="tumpuk sempit">' +
        (p.length ? p.map(function (x) { return ui.kartuPengingat(x, true); }).join('') : ui.kosong('centang', 'Tidak ada pengingat', 'Semua beres untuk saat ini.')) +
        '<p class="catatan-kaki">Pengingat muncul di aplikasi saat kamu membukanya. Budget+ versi web belum mengirim notifikasi ke HP.</p>' +
        '</div>'
    };
  };

  /* ================= B-02 · Catat transaksi (papan angka) ================= */

  function ubinKategori(jenis, kat) {
    var daftar = BP.kategori(jenis);
    if (!daftar.some(function (k) { return k.nama === kat; })) kat = daftar[0].nama;
    return daftar.map(function (k) {
      return '<label class="ubin-kategori"><input type="radio" name="kategori" value="' + esc(k.nama) + '"' + (k.nama === kat ? ' checked' : '') + ' data-ganti="kategori-catat">' +
        '<span class="ikon-kotak">' + ikon(k.ikon, 24) + '</span><span>' + esc(k.nama) + '</span></label>';
    }).join('');
  }

  function papanAngka() {
    var kunci = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'hapus'];
    return '<div class="papan-angka" role="group" aria-label="Papan angka untuk nominal">' + kunci.map(function (k) {
      if (k === 'hapus') return '<button type="button" tabindex="-1" data-aksi="papan" data-k="hapus" aria-label="Hapus satu angka. Tekan lama untuk mengosongkan.">' + ikon('hapusAngka', 24) + '</button>';
      return '<button type="button" tabindex="-1" data-aksi="papan" data-k="' + k + '">' + k + '</button>';
    }).join('') + '</div>';
  }

  // Isian Catat yang belum disimpan. Disimpan di memori supaya tidak hilang saat pengguna
  // menggeser ke tab lain lalu kembali. Hilang bila halaman dimuat ulang.
  var drafCatat = null;
  function simpanDraf() {
    var f = document.querySelector('form[data-form="catat"]');
    if (!f || f.elements.idTrx || f.elements.asalDompet) return;
    var jenis = BP.nilaiRadio(f, 'jenis');
    drafCatat = {
      // Segmen "Pindah" membuka halaman lain. Jenis isian yang ditinggalkan tetap yang terakhir dipilih.
      jenis: jenis === 'pindah' && drafCatat ? drafCatat.jenis : jenis, kategori: BP.nilaiRadio(f, 'kategori'), hari: BP.hariIni(),
      nominal: BP.nilaiUang(f.elements.nominal), tanggal: f.elements.tanggal.value, catatan: f.elements.catatan.value,
      dompet: f.elements.dompet ? f.elements.dompet.value : null
    };
    if (!drafCatat.nominal && !drafCatat.catatan.trim()) drafCatat = null;
  }

  // Papan angka dipakai bersama oleh Catat dan Pindah. pasangPapan mengembalikan isian nominal.
  BP.papanAngka = papanAngka;
  BP.pasangPapan = function (main) {
    var inp = main.querySelector('#nominal');
    if (!inp) return null;
    BP.ukurNominal(inp);
    // Di HP, papan angka Budget+ menggantikan keyboard bawaan agar tidak menutupi layar.
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) inp.setAttribute('inputmode', 'none');
    pasangTekanLama(main);
    // Pesan galat menempati tulisan "Nominal", jadi langsung hilang begitu isiannya diperbaiki.
    function bersihkanGalat() { var g = document.getElementById('galatCatat'); if (g && g.textContent) galat(inp.form, ''); }
    inp.form.addEventListener('input', bersihkanGalat);
    inp.form.addEventListener('change', bersihkanGalat);
    // Tombol papan angka tidak mengambil fokus, jadi Enter tetap menyimpan dan ketikan tetap masuk ke nominal.
    var papan = main.querySelector('.papan-angka');
    if (papan) papan.addEventListener('mousedown', function (e) { e.preventDefault(); });
    document.addEventListener('keydown', ketikDiCatat);
    var kartu = main.querySelector('.kartu-nominal');
    if (kartu) kartu.addEventListener('click', function (e) { if (e.target !== inp) { try { inp.focus({ preventScroll: true }); } catch (x) { inp.focus(); } } });
    return inp;
  };

  // Dari segmen Pindah kembali ke Catat: isian yang belum disimpan tetap ada, jenisnya mengikuti pilihan.
  BP.keCatatJenis = function (jenis) {
    if (drafCatat) { drafCatat.jenis = jenis; BP.ganti('#/catat'); } else BP.ganti('#/catat?jenis=' + jenis);
  };

  hal.catat = function (q) {
    var t = q.id ? BP.cariTrx(q.id) : null;
    if (q.id && !t) return ui.tidakDitemukan('Transaksi tidak ditemukan', 'Mungkin sudah dihapus.', '#/riwayat', 'Ke Riwayat', 'beranda m-riwayat');
    // Dibuka dari detail dompet (?dompet=): layar turunan, dompet itu langsung terpilih, kembali ke detailnya.
    var wAsal = !t && q.dompet ? BP.cariDompet(q.dompet) : null;
    if (wAsal && (wAsal.dihapus || wAsal.arsip)) wAsal = null;
    var anak = !!wAsal;
    var dr = !t && !anak && !q.jenis && !q.nominal && !q.kategori && !q.catatan ? drafCatat : null;
    var jenis = t ? t.jenis : dr ? (dr.jenis === 'masuk' ? 'masuk' : 'keluar') : (q.jenis === 'masuk' ? 'masuk' : 'keluar');
    var kat = t ? t.kategori : dr ? dr.kategori : (q.kategori || '');
    var nominal = t ? t.nominal : dr ? dr.nominal : (H.parseAngka(q.nominal) || 0);
    var tanggal = t ? t.tanggal : dr && H.validISO(dr.tanggal) ? dr.tanggal : (H.validISO(q.tanggal) ? q.tanggal : BP.hariIni());
    var catatan = t ? t.catatan : dr ? (dr.catatan || '').slice(0, 120) : (q.catatan || '').slice(0, 120);
    var dompetId = t ? t.dompetId : wAsal ? wAsal.id : dr && BP.dompetBisaDipakai(dr.dompet) ? dr.dompet : BP.dompetPilihan();
    var katAwal = BP.kategori(jenis).some(function (k) { return k.nama === kat; }) ? kat : BP.kategori(jenis)[0].nama;

    var tautan = '';
    if (t && t.sumber === 'auto') tautan += ui.kotakInfo('Transaksi ini dibuat dari jadwal Auto Catat.', '', 'ulang');
    if (t && t.splitId) tautan += ui.kotakInfo('Transaksi ini adalah bagianmu dari <a href="#/split-bill/detail?id=' + encodeURIComponent(t.splitId) + '">split bill</a>. Pembagian di split bill tidak ikut berubah.', '', 'struk');
    if (t && t.zakatId) tautan += ui.kotakInfo('Transaksi ini terhubung dengan riwayat zakat. Nominal di riwayat zakat tidak ikut berubah.', 'emas', 'zakat');
    if (t && t.jenis === 'masuk' && BP.diBukuKas(t)) {
      tautan += BP.alokasiUntuk(t.id) ? ui.kotakInfo('Pemasukan ini sudah dibagi. <a href="#/alokasi/usulan?trx=' + encodeURIComponent(t.id) + '">Lihat pembagiannya</a>.', '', 'budget')
        : ui.kotakInfo('Pemasukan ini belum dibagi. <a href="#/alokasi/usulan?trx=' + encodeURIComponent(t.id) + '">Lihat usulan alokasi</a>.', '', 'budget');
    }
    // Mengubah transaksi tetap dua pilihan. Catat baru punya pilihan ketiga, Pindah antardompet.
    var opsiJenis = [['keluar', 'Pengeluaran'], ['masuk', 'Pemasukan']];
    if (!t) opsiJenis.push(['pindah', 'Pindah']);

    var html = '<form class="form-catat' + (t ? ' ubah' : '') + '" data-form="catat" novalidate>' + (t ? '<input type="hidden" name="idTrx" value="' + esc(t.id) + '">' : '') +
      (anak ? '<input type="hidden" name="asalDompet" value="' + esc(wAsal.id) + '">' : '') +
      '<div class="layar-catat"><div class="kiri tumpuk-16">' +
        '<div class="segmen" role="radiogroup" aria-label="Jenis transaksi">' + ui.radioSegmen('jenis', opsiJenis, jenis, 'jenis-catat') + '</div>' +
        '<div class="kartu-nominal"><span class="ikon-kotak" id="ikonNominal" aria-hidden="true">' + ikon(BP.ikonKategori(katAwal, jenis), 24) + '</span>' +
          '<div class="isi-nominal"><label for="nominal">Nominal</label><p class="galat" id="galatCatat" role="alert"></p><div class="baris-nominal"><b aria-hidden="true">Rp</b>' +
          '<input class="input-nominal" id="nominal" name="nominal" data-uang inputmode="numeric" autocomplete="off" enterkeyhint="done" placeholder="0" value="' + (nominal ? H.formatAngka(nominal) : '') + '" aria-describedby="galatCatat"></div></div></div>' +
        '<fieldset><legend>Kategori</legend><div class="kisi-kategori" id="kisiKategori">' + ubinKategori(jenis, katAwal) + '</div></fieldset>' +
        '<div class="baris-kecil">' +
          ui.isianTanggal({ label: 'Tanggal', nama: 'tanggal', nilai: tanggal, ringkas: true }) +
          '<label class="kolom-ikon">' + ikon('pensil', 18) + '<span class="sr">Catatan</span><input class="isian" name="catatan" maxlength="120" placeholder="Catatan (opsional)" value="' + esc(catatan) + '" enterkeyhint="done"></label>' +
        '</div>' +
        ui.pilihDompet({ nama: 'dompet', label: labelDompet(jenis), terpilih: dompetId, bolehDihapus: !!t, ringkas: true }) + tautan +
      '</div>' +
      '<div class="dok-catat tumpuk">' + papanAngka() +
        '<button class="tombol tombol-primer tombol-penuh" type="submit">' + ikon('centang', 20) + (t ? 'Simpan perubahan' : 'Simpan') + '</button></div></div>' +
      '<div class="bawah-catat tumpuk">' +
        (t ? '<button class="tombol tombol-bahaya tombol-penuh" type="button" data-aksi="hapus-trx" data-id="' + esc(t.id) + '">' + ikon('sampah', 18) + 'Hapus transaksi</button>'
          : (dr ? '<button type="button" class="tautan kecil" data-aksi="kosongkan-catat" style="align-self:center">Kosongkan isian</button>' : '') +
            (anak ? '' : '<a class="tautan kecil" href="#/auto-catat/jadwal" style="align-self:center">Transaksi rutin? Jadwalkan lewat Auto Catat</a>')) +
      '</div></form>';

    var o = {
      judul: t ? 'Ubah transaksi' : 'Catat transaksi', nav: 'catat m-catat', html: html,
      setelah: function (main) {
        var inp = BP.pasangPapan(main);
        if (!inp || t) return;
        if (!anak) {
          inp.form.addEventListener('input', simpanDraf);
          inp.form.addEventListener('change', simpanDraf);
        }
        try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); }
        // Isian yang ditinggalkan kemarin dilanjutkan dengan tanggalnya, tetapi diberi tahu supaya tidak salah hari.
        if (dr && dr.hari !== BP.hariIni()) {
          if (tanggal === dr.hari) BP.toast('Melanjutkan isian ' + H.formatTanggal(tanggal, 'pendek') + ' yang belum disimpan. Periksa tanggalnya.');
          dr.hari = BP.hariIni();
        }
      }
    };
    // Catat baru adalah tab (bisa digeser ke tab lain). Mengubah transaksi dan Catat dari detail dompet adalah layar turunan.
    if (t) { o.kembali = '#/riwayat'; o.tanpaNav = true; }
    else if (anak) { o.kembali = '#/dompet/detail?id=' + encodeURIComponent(wAsal.id); o.tanpaNav = true; }
    else o.judulAtas = true;
    return o;
  };

  // Di komputer, angka yang diketik saat fokus tidak di kolom teks (misalnya sesudah memilih kategori)
  // tetap masuk ke nominal. Pendengar ini melepas dirinya sendiri saat layar berpapan angka (Catat, Pindah) ditutup.
  function ketikDiCatat(e) {
    if (!document.querySelector('.papan-angka')) { document.removeEventListener('keydown', ketikDiCatat); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    var a = document.activeElement;
    if (a && a.matches && a.matches('textarea, select, input:not([type="radio"]):not([type="checkbox"])')) return;
    var k = /^[0-9]$/.test(e.key) ? e.key : e.key === 'Backspace' ? 'hapus' : null;
    if (!k) return;
    e.preventDefault();
    aksi.papan({ getAttribute: function () { return k; } });
  }

  aksi['kosongkan-catat'] = function () {
    drafCatat = null;
    BP.renderUlang();
  };

  var lewatiKlikHapus = false;
  function pasangTekanLama(main) {
    var tombol = main.querySelector('[data-k="hapus"]');
    if (!tombol) return;
    var timer = null;
    tombol.addEventListener('pointerdown', function () {
      lewatiKlikHapus = false;
      clearTimeout(timer);
      timer = setTimeout(function () {
        var inp = document.getElementById('nominal');
        if (inp) { inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); }
        simpanDraf();
        lewatiKlikHapus = true;
        try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) { /* abaikan */ }
      }, 550);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
      tombol.addEventListener(ev, function () { clearTimeout(timer); });
    });
    tombol.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  aksi.papan = function (el) {
    var inp = document.getElementById('nominal');
    if (!inp) return;
    var k = el.getAttribute('data-k');
    var digit = inp.value.replace(/\D/g, '').replace(/^0+/, '');
    if (k === 'hapus') {
      if (lewatiKlikHapus) { lewatiKlikHapus = false; return; }
      digit = digit.slice(0, -1);
    } else {
      if (!digit && /^0+$/.test(k)) return; // nol di depan tidak berarti
      if ((digit + k).length > 12) { BP.toast('Nominal paling besar Rp999.999.999.999'); return; }
      digit = digit + k;
    }
    inp.value = digit ? H.formatAngka(H.parseAngka(digit)) : '';
    // Beri tahu halaman (misalnya Pindah menghitung ulang saldo), hapus pesan galat, dan simpan draf.
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    simpanDraf();
  };

  function perbaruiIkonNominal() {
    var f = document.querySelector('form[data-form="catat"]');
    var el = document.getElementById('ikonNominal');
    if (!f || !el) return;
    var j = BP.nilaiRadio(f, 'jenis'), k = BP.nilaiRadio(f, 'kategori');
    if (j && k) el.innerHTML = ikon(BP.ikonKategori(k, j), 24);
  }

  BP.saatGanti['jenis-catat'] = function (el) {
    if (el.value === 'pindah') {
      var fa = el.form, asal = fa && fa.elements.asalDompet ? fa.elements.asalDompet.value : '';
      BP.ganti(asal ? '#/pindah?dari=' + encodeURIComponent(asal) : '#/pindah');
      return;
    }
    var lab = document.getElementById('pilih-dompet-label');
    if (lab) lab.textContent = labelDompet(el.value);
    var kisi = document.getElementById('kisiKategori');
    if (!kisi) return;
    var cur = kisi.querySelector('input:checked');
    kisi.innerHTML = ubinKategori(el.value, cur ? cur.value : '');
    kisi.classList.remove('segar');
    void kisi.offsetWidth;
    kisi.classList.add('segar');
    perbaruiIkonNominal();
  };
  BP.saatGanti['kategori-catat'] = perbaruiIkonNominal;

  form.catat = function (f) {
    galat(f, '');
    var nominal = BP.nilaiUang(f.elements.nominal);
    var jenis = BP.nilaiRadio(f, 'jenis') === 'masuk' ? 'masuk' : 'keluar';
    var kategori = BP.nilaiRadio(f, 'kategori');
    var tanggal = f.elements.tanggal.value;
    var catatan = f.elements.catatan.value.trim().slice(0, 120);
    if (nominal <= 0) return galat(f, 'Masukkan nominal lebih dari Rp0.', f.elements.nominal);
    if (!kategori) return galat(f, 'Pilih kategori terlebih dahulu.');
    if (!H.validISO(tanggal)) return galat(f, 'Pilih tanggal yang valid.', f.elements.tanggal);
    var dt = d();
    var idLama = f.elements.idTrx ? f.elements.idTrx.value : '';
    var t = idLama ? BP.cariTrx(idLama) : null;
    if (idLama && !t) { BP.toast('Transaksi tidak ditemukan.'); BP.ganti('#/riwayat'); return; }
    var dompetId = BP.dompetDariForm(f, 'dompet', t ? t.dompetId : null);
    if (!dompetId) return galat(f, 'Pilih dompet terlebih dahulu.', f.elements.dompet);
    if (t) {
      t.jenis = jenis; t.nominal = nominal; t.kategori = kategori; t.tanggal = tanggal; t.catatan = catatan; t.dompetId = dompetId;
      var al = BP.alokasiUntuk(t.id);
      if (al) {
        if (jenis === 'masuk') al.pendapatan = nominal;
        else dt.alokasi = dt.alokasi.filter(function (a) { return a !== al; });
      }
      BP.simpan();
      BP.toast('Perubahan tersimpan');
      BP.kembali('#/riwayat');
      return;
    }
    var baru = { id: BP.uid(), jenis: jenis, nominal: nominal, kategori: kategori, tanggal: tanggal, catatan: catatan, sumber: 'manual', jadwalId: null, splitId: null, zakatId: null, dompetId: dompetId, dibuat: Date.now() };
    dt.transaksi.push(baru);
    dt.pengaturan.dompetTerakhir = dompetId;
    BP.simpan();
    var w = BP.cariDompet(dompetId), luar = !!(w && !w.bukuKas);
    var di = w && BP.dompetAda().length > 1 ? ' di ' + w.nama : '';
    var asal = f.elements.asalDompet ? f.elements.asalDompet.value : '';
    if (!asal) drafCatat = null; // Catat dari detail dompet punya isian sendiri; isian di tab Catat dibiarkan
    // Pemasukan di dompet buku kas langsung ditawari pembagian (robo budgeting). Di luar buku kas tidak dibagi.
    if (jenis === 'masuk' && !luar) {
      BP.toast('Pemasukan ' + rp(nominal) + ' tersimpan' + di + '. Ini usulan pembagiannya.', 'centang');
      BP.ganti('#/alokasi/usulan?trx=' + encodeURIComponent(baru.id));
      return;
    }
    BP.toast((jenis === 'masuk' ? 'Pemasukan ' : 'Pengeluaran ') + rp(nominal) + ' tersimpan' + di + (luar ? ' (di luar buku kas)' : ''), 'centang');
    if (asal) BP.kembali('#/dompet/detail?id=' + encodeURIComponent(asal));
    else BP.ganti('#/beranda');
  };

  aksi['hapus-trx'] = function (el) {
    var id = el.getAttribute('data-id'), t = BP.cariTrx(id);
    if (!t) return;
    BP.tanya({
      judul: 'Hapus transaksi ini?',
      isi: esc((t.catatan || t.kategori) + ' ' + rp(t.nominal) + ', ' + H.formatTanggal(t.tanggal, 'sedang')) + '. Tindakan ini tidak bisa dibatalkan.',
      ya: 'Hapus', bahaya: true
    }).then(function (ok) {
      if (!ok) return;
      BP.hapusTrx(id);
      BP.simpan();
      BP.toast('Transaksi dihapus');
      BP.kembali('#/riwayat');
    });
  };

  /* ================= B-03 · Riwayat ================= */

  // Lingkup Riwayat dan Ringkasan: buku kas (bawaan) atau satu dompet (?dompet=id).
  function lingkupDompet(q) {
    var w = q.dompet ? BP.cariDompet(q.dompet) : null;
    return w && !w.dihapus ? w : null;
  }
  // Deret pilihan dompet. Berganti pilihan menimpa entri riwayat (bukan halaman baru).
  function chipDompet(rute, bulan, w, tambahan, labelBukuKas) {
    var L = BP.dompetAda();
    if (L.length < 2) return '';
    var dasar = '#/' + rute + '?bulan=' + bulan + (tambahan ? '&' + tambahan : '');
    function chip(href, label, aktif, wd) {
      return '<a class="chip' + (wd ? ' dw-' + wd.warna : '') + '" href="' + href + '"' + (aktif ? ' aria-current="page"' : '') + '>' + (wd ? '<i aria-hidden="true"></i>' : '') + esc(label) + '</a>';
    }
    return '<nav class="deret-chip" data-tanpa-geser aria-label="Pilih dompet">' + chip(dasar, labelBukuKas || 'Buku kas', !w) +
      L.map(function (x) { return chip(dasar + '&dompet=' + encodeURIComponent(x.id), x.nama + (x.arsip ? ' (arsip)' : ''), !!w && w.id === x.id, x); }).join('') + '</nav>';
  }
  function geserKeChip(main) {
    var deret = main.querySelector('.deret-chip'), c = deret && deret.querySelector('[aria-current]');
    if (c) deret.scrollLeft = Math.max(0, c.offsetLeft - (deret.clientWidth - c.offsetWidth) / 2);
  }

  hal.riwayat = function (q) {
    var bulan = ui.bulanDariQuery(q);
    var w = lingkupDompet(q);
    var banyak = BP.dompetAda().length > 1;
    var jenis = q.jenis === 'masuk' || q.jenis === 'keluar' || (q.jenis === 'pindah' && banyak) ? q.jenis : '';
    var peta = BP.petaBukuKas();
    var semua = BP.aktivitas(w ? { dompetId: w.id, bulan: bulan } : { bukuKas: true, bulan: bulan });
    var masuk = 0, keluar = 0;
    semua.forEach(function (x) { if (x.jenis === 'trx') { if (x.data.jenis === 'masuk') masuk += x.data.nominal; else keluar += x.data.nominal; } });
    var daftar = jenis ? semua.filter(function (x) { return jenis === 'pindah' ? x.jenis === 'pindah' : x.jenis === 'trx' && x.data.jenis === jenis; }) : semua;
    var qd = w ? 'dompet=' + encodeURIComponent(w.id) : '';
    function saring(nilai, label) {
      return '<a href="#/riwayat?bulan=' + bulan + (nilai ? '&jenis=' + nilai : '') + (qd ? '&' + qd : '') + '"' + (nilai === jenis ? ' aria-current="page"' : '') + '>' + label + '</a>';
    }
    var html = '<div class="tumpuk-16 sempit">' + ui.pilihBulan('riwayat', bulan, [jenis ? 'jenis=' + jenis : '', qd].filter(Boolean).join('&')) +
      chipDompet('riwayat', bulan, w, jenis ? 'jenis=' + jenis : '') +
      '<div class="kisi-2">' +
        '<div class="kartu tumpuk-4"><span class="label redup">Pemasukan</span><strong class="angka primer">' + rp(masuk) + '</strong></div>' +
        '<div class="kartu tumpuk-4"><span class="label redup">Pengeluaran</span><strong class="angka merah">' + rp(keluar) + '</strong></div>' +
      '</div>' +
      '<nav class="segmen" aria-label="Saring jenis catatan">' + saring('', 'Semua') + saring('masuk', 'Pemasukan') + saring('keluar', 'Pengeluaran') + (banyak ? saring('pindah', 'Pindah') : '') + '</nav>';
    if (semua.length > 6) {
      html += '<label class="kolom-ikon">' + ikon('cari', 18) + '<span class="sr">Cari catatan</span><input class="isian" type="search" placeholder="Cari catatan atau kategori" data-ubah="cari-riwayat" autocomplete="off"></label>';
    }
    if (!daftar.length) {
      var apa = jenis === 'masuk' ? 'pemasukan' : jenis === 'keluar' ? 'pengeluaran' : jenis === 'pindah' ? 'catatan pindah' : 'catatan';
      var di = w ? ' di ' + w.nama : banyak ? ' di dompet buku kas' : '';
      var tombol = w && w.arsip ? '<a class="tombol tombol-garis" href="#/dompet/detail?id=' + encodeURIComponent(w.id) + '">Detail dompet</a>'
        : jenis === 'pindah' ? '<a class="tombol tombol-primer" href="#/pindah' + (w ? '?dari=' + encodeURIComponent(w.id) : '') + '">Pindah saldo</a>'
        : '<a class="tombol tombol-primer" href="#/catat' + (w ? '?dompet=' + encodeURIComponent(w.id) + (jenis ? '&jenis=' + jenis : '') : jenis ? '?jenis=' + jenis : '') + '">Catat transaksi</a>';
      html += ui.kosong('dokumen', 'Belum ada ' + apa, 'Tidak ada ' + apa + esc(di) + ' pada ' + H.namaBulan(bulan) + '.', tombol);
    } else {
      var grup = {}, urutan = [];
      daftar.forEach(function (x) {
        if (!grup[x.tanggal]) { grup[x.tanggal] = []; urutan.push(x.tanggal); }
        grup[x.tanggal].push(x);
      });
      html += urutan.map(function (tg) {
        var g = grup[tg];
        // Selisih harian dari sudut pandang lingkup ini: pindah sesama dompet buku kas tidak mengubah saldo buku kas.
        var bersih = g.reduce(function (a, x) { return a + BP.efekAktivitas(x, w ? w.id : null, peta); }, 0);
        return '<section class="tumpuk-8 grup-tanggal" data-tanggal="' + tg + '"><div class="baris-antara"><h2 class="judul-kecil">' + H.formatTanggal(tg, 'panjang') + '</h2>' +
          '<span class="kecil redup angka">' + rp(bersih, true) + '</span></div>' +
          '<div class="kartu-daftar">' + g.map(function (x) { return ui.barisAktivitas(x, { dompetId: w ? w.id : null, peta: peta, tanggal: false }); }).join('') + '</div></section>';
      }).join('');
      html += '<p class="kecil redup tengah" id="hasilCari" aria-live="polite"></p>';
    }
    html += '</div>';
    return {
      judul: 'Riwayat', kembali: '#/beranda', nav: 'beranda m-riwayat', html: html, setelah: geserKeChip,
      // Dompet arsip tidak menerima catatan baru.
      aksiAtas: w && w.arsip ? '' : '<a class="tombol-ikon" href="#/catat' + (w ? '?dompet=' + encodeURIComponent(w.id) : '') + '" aria-label="Catat transaksi">' + ikon('tambah', 22) + '</a>'
    };
  };

  BP.saatKetik['cari-riwayat'] = function (el) {
    var kata = el.value.trim().toLowerCase();
    var tampil = 0;
    document.querySelectorAll('.grup-tanggal').forEach(function (g) {
      // Tanggal hanya tertulis di judul kelompok, dengan bulan disingkat. "5 juni" dan "5 jun" sama-sama ketemu.
      var ada = 0, t = g.getAttribute('data-tanggal'), tanggal = (H.formatTanggal(t, 'panjang') + ' ' + H.formatTanggal(t, 'penuh')).toLowerCase();
      g.querySelectorAll('.baris-trx').forEach(function (b) {
        var cocok = !kata || tanggal.indexOf(kata) >= 0 || b.textContent.toLowerCase().indexOf(kata) >= 0;
        b.hidden = !cocok;
        if (cocok) ada++;
      });
      g.hidden = ada === 0;
      tampil += ada;
    });
    var info = document.getElementById('hasilCari');
    if (info) info.textContent = kata ? (tampil ? tampil + ' catatan cocok' : 'Tidak ada catatan yang cocok') : '';
  };

  /* ================= B-03 · Ringkasan bulanan ================= */

  function batangKategori(daftar) {
    return '<div class="daftar-batang">' + daftar.map(function (k) {
      return '<div class="tumpuk-8"><div class="baris-antara"><span class="baris" style="gap:8px"><span class="ikon-bulat" style="width:28px;height:28px">' + ikon(BP.ikonKategori(k.nama, 'keluar'), 16) + '</span><strong>' + esc(k.nama) + '</strong></span>' +
        '<span class="angka"><strong>' + rp(k.nominal) + '</strong> <span class="kecil redup">' + H.formatPersen(k.porsi) + '</span></span></div>' +
        '<div class="batang" aria-hidden="true"><span style="width:' + (k.porsi * 100).toFixed(1) + '%"></span></div></div>';
    }).join('') + '</div>';
  }
  function barisNilai(label, nilai, kelas) {
    return '<div class="baris-antara"><span>' + label + '</span><strong class="angka ' + (kelas || '') + '">' + nilai + '</strong></div>';
  }
  function teksJatah(n, jatah) {
    if (!(jatah > 0)) return '';
    if (Math.abs(n - jatah) < 1000) return ' · sesuai jatah';
    return n < jatah ? ' · kurang ' + rp(jatah - n) + ' dari jatah' : ' · lebih dari jatah';
  }
  // Jatah satu pos dari pemasukan bulan itu: menurut pembagian yang disetujui, atau persen usulan bila belum dibagi.
  function jatahPos(kunci, trx, bulan) {
    var usulan = PAR.alokasi.pos.filter(function (x) { return x.kunci === kunci; })[0].persen, masuk = 0, jatah = 0;
    trx.forEach(function (t) {
      if (t.jenis !== 'masuk' || t.tanggal.slice(0, 7) !== bulan) return;
      var al = BP.alokasiUntuk(t.id);
      masuk += t.nominal;
      jatah += H.bagianPersen(t.nominal, al ? al.persen[kunci] : usulan);
    });
    return { nominal: jatah, persen: masuk > 0 ? jatah / masuk : usulan };
  }

  // Ringkasan satu dompet: perubahan saldo bulan itu dan pengeluaran per kategori.
  function ringkasanDompet(w, bulan) {
    var dt = d(), masuk = 0, keluar = 0, pMasuk = 0, pKeluar = 0, sesuai = 0, trx = [];
    dt.transaksi.forEach(function (t) {
      if (t.dompetId !== w.id || t.tanggal.slice(0, 7) !== bulan) return;
      trx.push(t);
      if (t.jenis === 'masuk') masuk += t.nominal; else keluar += t.nominal;
    });
    dt.pindah.forEach(function (p) {
      if (p.tanggal.slice(0, 7) !== bulan) return;
      if (p.ke === w.id) pMasuk += p.nominal;
      if (p.dari === w.id) pKeluar += p.nominal;
    });
    dt.penyesuaian.forEach(function (x) { if (x.dompetId === w.id && x.tanggal.slice(0, 7) === bulan) sesuai += x.selisih; });
    var hrefDetail = '#/dompet/detail?id=' + encodeURIComponent(w.id);
    if (!(trx.length || pMasuk || pKeluar || sesuai)) {
      return ui.kosong('grafik', 'Belum ada catatan di ' + w.nama, 'Pada ' + H.namaBulan(bulan) + ' belum ada transaksi atau pindah di dompet ini.',
        w.arsip ? '<a class="tombol tombol-garis" href="' + hrefDetail + '">Detail dompet</a>' : '<a class="tombol tombol-primer" href="#/catat?dompet=' + encodeURIComponent(w.id) + '">Catat transaksi</a>');
    }
    var ubah = masuk - keluar + pMasuk - pKeluar + sesuai;
    var rb = H.ringkasBulan(trx, bulan);
    var html = '<section class="kartu tumpuk-8" aria-labelledby="judulUbah"><div class="baris">' + ui.ikonDompet(w) +
        '<div class="isi-penuh tumpuk-4"><span class="label redup" id="judulUbah">Perubahan saldo ' + esc(w.nama) + '</span>' +
        ui.besar(rp(ubah, true), ubah < 0 ? 'merah' : '') + '</div></div>' +
      '<div class="tumpuk-8">' + barisNilai('Pemasukan', rp(masuk)) + barisNilai('Pengeluaran', rp(-keluar), keluar ? 'merah' : '') +
        (pMasuk ? barisNilai('Pindah masuk', rp(pMasuk, true)) : '') + (pKeluar ? barisNilai('Pindah keluar', rp(-pKeluar)) : '') +
        (sesuai ? barisNilai('Penyesuaian saldo', rp(sesuai, true)) : '') + '</div>' +
      '<p class="kecil redup">Saldo sekarang ' + rp(BP.saldoDompet()[w.id] || 0) + (w.bukuKas ? '. Dompet ini dihitung di buku kas.' : '. Dompet ini di luar buku kas, jadi tidak menambah saldo buku kas.') + '</p></section>';
    if (rb.kategori.length) html += '<section class="kartu tumpuk-16"><h2>Pengeluaran per kategori</h2>' + batangKategori(rb.kategori) + '</section>';
    html += '<div class="aksi-dua"><a class="tombol tombol-garis" href="' + hrefDetail + '">Detail dompet</a><a class="tombol tombol-lembut" href="#/riwayat?bulan=' + bulan + '&dompet=' + encodeURIComponent(w.id) + '">Lihat transaksi</a></div>';
    return html;
  }

  // B-03 dengan F-08: sisa di buku kas = pemasukan − pengeluaran − disisihkan + diambil dari tabungan.
  hal.ringkasan = function (q) {
    var bulan = ui.bulanDariQuery(q);
    var w = lingkupDompet(q);
    var rw = BP.ringkasDompet();
    var bIni = BP.bulanIni();
    var html = '<div class="tumpuk-16 sempit">' + ui.pilihBulan('ringkasan', bulan, w ? 'dompet=' + encodeURIComponent(w.id) : '') +
      chipDompet('ringkasan', bulan, w, '', 'Buku kas (' + rw.jumlahBukuKas + ' dompet)');
    var o = { judul: 'Ringkasan bulanan', kembali: '#/beranda', nav: 'beranda m-ringkasan', setelah: geserKeChip };
    if (w) { o.html = html + ringkasanDompet(w, bulan) + '</div>'; return o; }
    var trx = BP.trxBukuKas();
    var rb = H.ringkasBulan(trx, bulan);
    var bLalu = H.tambahBulan(bulan, -1);
    var lalu = H.ringkasBulan(trx, bLalu);
    var peta = BP.petaBukuKas(), sisih = 0, ambil = 0, keDompet = {};
    d().pindah.forEach(function (p) {
      if (p.tanggal.slice(0, 7) !== bulan) return;
      var j = BP.jenisPindah(p, peta);
      if (j === 'sisih') { sisih += p.nominal; keDompet[p.ke] = (keDompet[p.ke] || 0) + p.nominal; }
      else if (j === 'ambil') ambil += p.nominal;
    });
    var sesuai = d().penyesuaian.reduce(function (a, x) { return a + (peta[x.dompetId] !== false && x.tanggal.slice(0, 7) === bulan ? x.selisih : 0); }, 0);
    if (!rb.jumlah && !sisih && !ambil) {
      o.html = html + ui.kosong('grafik', 'Belum ada catatan di ' + H.namaBulan(bulan), 'Ringkasan muncul setelah ada transaksi di bulan ini.', '<a class="tombol tombol-primer" href="#/catat">Catat transaksi</a>') + '</div>';
      return o;
    }
    var sisa = rb.masuk - rb.keluar - sisih + ambil;
    var adaLuar = rw.jumlahLuar > 0 || sisih > 0 || ambil > 0;
    html += '<section class="kartu tumpuk-8" aria-labelledby="judulSisa"><span class="label redup" id="judulSisa">Sisa di buku kas ' + (bulan === bIni ? 'bulan ini' : H.namaBulan(bulan)) + '</span>' +
      ui.besar(rp(sisa, true), sisa < 0 ? 'merah' : '') +
      '<div class="tumpuk-8">' + barisNilai('Pemasukan', rp(rb.masuk)) + barisNilai('Pengeluaran', rp(-rb.keluar), rb.keluar ? 'merah' : '') +
        (adaLuar ? barisNilai('Disisihkan', rp(-sisih)) : '') + (ambil ? barisNilai('Diambil dari tabungan', rp(ambil, true)) : '') + '</div>' +
      (adaLuar ? '<p class="kecil redup">Sisa = pemasukan − pengeluaran − yang disisihkan ke dompet di luar buku kas' + (ambil ? ' + yang diambil dari tabungan' : '') + '. Pindah sesama dompet buku kas tidak dihitung.</p>' : '') +
      (sesuai ? '<p class="kecil redup">Belum termasuk penyesuaian saldo ' + rp(sesuai, true) + ' pada bulan ini.</p>' : '') +
      '</section>';
    var kalimat = [];
    if (bulan === bIni) kalimat.push('Bulan berjalan, data sampai hari ini.');
    if (rb.masuk > 0) kalimat.push('Pengeluaran ' + H.formatPersen(rb.keluar / rb.masuk) + ' dari pemasukan.');
    if (lalu.keluar > 0 && rb.keluar > 0 && bulan !== bIni) {
      var ubah = (rb.keluar - lalu.keluar) / lalu.keluar;
      kalimat.push(Math.abs(ubah) < 0.005 ? 'Pengeluaran sama dengan ' + H.namaBulanSaja(bLalu) + '.' : 'Pengeluaran ' + (ubah > 0 ? 'naik ' : 'turun ') + H.formatPersen(Math.abs(ubah)) + ' dibanding ' + H.namaBulanSaja(bLalu) + '.');
    }
    if (kalimat.length) html += '<p class="redup">' + kalimat.join(' ') + '</p>';
    // Rasio menabung: (yang disisihkan − yang diambil lagi) ÷ pemasukan, dibanding anjuran OJK minimal 10%.
    if (adaLuar && rb.masuk > 0) {
      var batasMin = PAR.arusKas.batas.tabunganMin, bersih = sisih - ambil, rasio = bersih / rb.masuk;
      var persenSisih = H.formatPersenBatas(rasio, batasMin) + ' dari pemasukan' + (ambil ? ' setelah dikurangi yang diambil' : '');
      var anjuran = 'Anjuran OJK minimal ' + H.formatPersen(batasMin);
      html += rasio >= batasMin
        ? ui.kotakInfo('Kamu menyisihkan ' + persenSisih + '. ' + anjuran + ', jadi kebiasaan menabungmu sudah baik.', '', 'celengan')
        : ui.kotakInfo((bersih < 0 ? 'Yang diambil dari tabungan ' + rp(-bersih) + ' lebih banyak daripada yang disisihkan. ' : 'Kamu baru menyisihkan ' + persenSisih + '. ') +
          anjuran + ' atau ' + rp(Math.ceil(rb.masuk * batasMin)) + '.' + (bulan === bIni ? ' <a href="#/pindah">Sisihkan ke dompet tabungan</a>.' : ''), 'peringatan');
    }
    var ids = Object.keys(keDompet).sort(function (a, b) { return keDompet[b] - keDompet[a]; });
    if (ids.length) {
      var dt = d(), jDD = jatahPos('danaDarurat', trx, bulan), jP = jatahPos('pensiun', trx, bulan);
      html += '<section class="tumpuk-8"><div class="judul-bagian"><h2>Disisihkan ' + (bulan === bIni ? 'bulan ini' : H.namaBulanSaja(bulan)) + '</h2><strong class="angka">' + rp(sisih) + '</strong></div><div class="kartu-daftar">' +
        ids.map(function (id) {
          var wk = BP.cariDompet(id), n = keDompet[id], ket;
          if (id === dt.danaDarurat.dompetId) ket = 'Pos dana darurat ' + H.formatPersen(jDD.persen) + teksJatah(n, jDD.nominal);
          else if (id === dt.pensiun.dompetId) ket = 'Pos pensiun ' + H.formatPersen(jP.persen) + teksJatah(n, jP.nominal);
          else {
            var g = dt.tujuan.filter(function (x) { return x.dompetId === id && x.status === 'berjalan'; })[0] || dt.tujuan.filter(function (x) { return x.dompetId === id; })[0];
            ket = g ? 'Tujuan ' + g.nama : 'Di luar buku kas';
          }
          var buka = wk && !wk.dihapus;
          var isi = ui.ikonDompet(wk) + '<span class="teks"><span class="nama">' + esc(BP.namaDompet(id)) + '</span><span class="ket">' + esc(ket) + '</span></span>' +
            '<span class="sisi-kanan"><span class="nominal angka">' + rp(n) + '</span>' + (buka ? ikon('kanan', 18) : '') + '</span>';
          return buka ? '<a class="baris-dompet luar" href="#/dompet/detail?id=' + encodeURIComponent(id) + '">' + isi + '</a>' : '<div class="baris-dompet luar">' + isi + '</div>';
        }).join('') + '</div></section>';
    }
    if (rb.kategori.length) html += '<section class="kartu tumpuk-16"><h2>Pengeluaran per kategori</h2>' + batangKategori(rb.kategori) + '</section>';
    html += '<div class="kartu-daftar">' + ui.barisMenu({ href: '#/tren?bulan=' + bulan, ikon: 'batang', judul: 'Lihat trennya', ket: 'Bandingkan 3, 6, atau 12 bulan' }) + '</div>' +
      '<div class="aksi-dua"><a class="tombol tombol-garis" href="#/budget?tab=arus-kas&bulan=' + bulan + '">Cek arus kas</a><a class="tombol tombol-lembut" href="#/riwayat?bulan=' + bulan + '">Lihat transaksi</a></div></div>';
    o.html = html;
    return o;
  };

  /* ================= B-04 s.d. B-06 · Auto Catat ================= */

  function nominalTunggu(n) {
    return '<span class="sisi-kanan"><strong class="angka">' + rp(n) + '</strong>' + ikon('kanan', 20) + '</span>';
  }

  hal['auto-catat'] = function () {
    var dt = d(), tunda = BP.tertunda();
    var html = '<div class="tumpuk-16 sempit">';
    if (!dt.pengaturan.autoCatat) html += ui.kotakInfo('Auto Catat sedang dimatikan, jadi jadwal tidak muncul untuk dikonfirmasi. <a href="#/pengaturan">Nyalakan di Pengaturan</a>.', 'peringatan');
    html += ui.kotakInfo('Auto Catat membuat catatan dari jadwal rutin seperti gaji, tagihan, dan cicilan. Budget+ tidak menarik atau memindahkan uang; setiap catatan menunggu konfirmasimu.', '', 'ulang');
    // Setoran tujuan yang dijadwalkan ikut menunggu konfirmasi: dicatat sebagai pindah setelah uangnya dipindahkan.
    var tundaTujuan = dt.pengaturan.autoCatat ? BP.setoranTertunda() : [];
    if ((tunda.length || tundaTujuan.length) && dt.pengaturan.autoCatat) {
      html += '<section class="tumpuk-8"><div class="judul-bagian"><h2>Menunggu konfirmasi</h2>' + ui.pil(String(tunda.length + tundaTujuan.length), 'emas') + '</div><div class="kartu-daftar">' +
        tunda.map(function (k) {
          return ui.barisMenu({
            href: '#/auto-catat/konfirmasi?k=' + encodeURIComponent(k.kunci), ikon: BP.ikonKategori(k.jadwal.kategori, k.jadwal.jenis),
            warna: k.jadwal.jenis === 'masuk' ? '' : 'merah', judul: k.jadwal.nama,
            ket: 'Jatuh tanggal ' + H.formatTanggal(k.tanggal, 'sedang'), kanan: nominalTunggu(k.jadwal.nominal)
          });
        }).join('') +
        tundaTujuan.map(function (k) {
          return ui.barisMenu({
            href: '#/pindah?tujuan=' + encodeURIComponent(k.tujuan.id), ikon: 'bendera', judul: 'Setoran ' + k.tujuan.nama,
            ket: 'Jatuh tanggal ' + H.formatTanggal(k.tanggal, 'sedang') + ' · ' + esc(BP.namaDompet(k.tujuan.dariDompetId) + ' ke ' + BP.namaDompet(k.tujuan.dompetId)),
            kanan: nominalTunggu(k.nominal)
          });
        }).join('') + '</div></section>';
    }
    html += '<section class="tumpuk-8"><div class="judul-bagian"><h2>Jadwal rutin</h2></div>';
    if (!dt.jadwal.length) {
      html += '<div class="kartu">' + ui.kosong('ulang', 'Belum ada jadwal', 'Tambahkan gaji, tagihan, atau cicilan yang rutin tiap bulan.') + '</div>';
    } else {
      html += '<div class="kartu-daftar">' + dt.jadwal.map(function (j) {
        var s = BP.statusJadwal(j);
        return ui.barisMenu({
          href: '#/auto-catat/jadwal?id=' + encodeURIComponent(j.id), ikon: BP.ikonKategori(j.kategori, j.jenis), warna: j.jenis === 'masuk' ? '' : 'merah',
          judul: j.nama, ket: (j.jenis === 'masuk' ? '+' : '−') + rp(j.nominal) + ' · tiap tanggal ' + j.hari + (j.ingatkan ? ' · diingatkan H−3' : ''),
          kanan: ui.pil(s.teks, s.jenis === 'emas' ? 'emas' : s.jenis === 'primer' ? '' : 'netral')
        });
      }).join('') + '</div>';
    }
    html += '</section>';
    var otomatis = BP.tujuanAktif().filter(function (g) { return g.otomatis; });
    if (otomatis.length) {
      var bIni = BP.bulanIni(), saldoW = BP.saldoDompet();
      html += '<section class="tumpuk-8"><div class="judul-bagian"><h2>Setoran tujuan</h2></div><div class="kartu-daftar">' + otomatis.map(function (g) {
        var r = BP.rencanaTujuan(g, saldoW), henti = BP.dompetPenghenti(g);
        var status = r.tercapai ? ui.pil('Terkumpul') : henti ? ui.pil('Dijeda', 'netral') : BP.sudahSetorBulan(g, bIni) ? ui.pil('Sudah disetor') : g.dilewati.indexOf(bIni) >= 0 ? ui.pil('Dilewati bulan ini', 'netral') : ui.pil('Tanggal ' + g.hariSetor, 'netral');
        return ui.barisMenu({
          href: '#/tujuan/detail?id=' + encodeURIComponent(g.id), ikon: 'bendera', judul: g.nama,
          ket: esc(henti ? 'Berhenti karena ' + (henti.dihapus ? 'dompetnya dihapus' : henti.nama + ' diarsipkan')
            : (r.lewat ? 'Lewat dari target ' + H.namaBulan(g.bulanTarget) : rp(r.setoranBulan || 0) + ' per bulan') + ' · ' + BP.namaDompet(g.dariDompetId) + ' ke ' + BP.namaDompet(g.dompetId)), kanan: status
        });
      }).join('') + '</div><p class="kecil redup">Setoran diatur di halaman tiap tujuan.</p></section>';
    }
    html += '<a class="tombol tombol-primer tombol-penuh" href="#/auto-catat/jadwal">' + ikon('tambah', 20) + 'Tambah jadwal</a></div>';
    return { judul: 'Auto Catat', kembali: '#/beranda', nav: 'catat m-auto', html: html };
  };

  hal['auto-catat/jadwal'] = function (q) {
    var j = q.id ? d().jadwal.filter(function (x) { return x.id === q.id; })[0] : null;
    if (q.id && !j) return ui.tidakDitemukan('Jadwal tidak ditemukan', 'Mungkin sudah dihapus.', '#/auto-catat', 'Ke Auto Catat', 'catat m-auto');
    var kini = BP.hariIni();
    var o = j || { nama: '', jenis: q.jenis === 'masuk' ? 'masuk' : 'keluar', nominal: 0, kategori: '', hari: Number(kini.slice(8, 10)), mulai: kini, aktif: true, ingatkan: false, dompetId: BP.dompetPilihan() };
    var html = '<form class="tumpuk-16 sempit" data-form="jadwal" novalidate>' + (j ? '<input type="hidden" name="idJadwal" value="' + esc(j.id) + '">' : '') +
      '<label class="kolom"><span>Nama jadwal</span><input class="isian" name="nama" maxlength="40" placeholder="Contoh: Gaji, Listrik, Cicilan motor" value="' + esc(o.nama) + '"></label>' +
      '<div class="segmen" role="radiogroup" aria-label="Jenis">' + ui.radioSegmen('jenis', [['keluar', 'Pengeluaran'], ['masuk', 'Pemasukan']], o.jenis, 'jenis-jadwal') + '</div>' +
      ui.isianUang({ label: 'Nominal per bulan', nama: 'nominal', nilai: o.nominal, wajib: true }) +
      ui.isianKategori({ label: 'Kategori', nama: 'kategori', jenis: o.jenis, nilai: o.kategori, ganti: 'kategori-jadwal' }) +
      ui.pilihDompet({ nama: 'dompet', label: labelDompet(o.jenis), terpilih: o.dompetId }) +
      '<div class="kisi-2">' +
        ui.isianHari({ label: 'Jatuh tiap bulan', nama: 'hari', nilai: o.hari, maks: 31, judul: 'Jatuh tanggal berapa?', ket: 'Bila bulannya lebih pendek (misalnya Februari), jadwal jatuh di hari terakhir bulan itu.' }) +
        ui.isianTanggal({ label: 'Mulai', nama: 'mulai', nilai: o.mulai, judul: 'Mulai kapan?', depan: true }) +
      '</div>' +
      '<label class="cek"><input type="checkbox" name="ingatkan"' + (o.ingatkan ? ' checked' : '') + '><span><strong>Ingatkan ' + PAR.cicilan.pengingatHariSebelum + ' hari sebelum jatuh tempo</strong><br><span class="kecil redup">Cocok untuk cicilan dan paylater. ' + esc(PAR.cicilan.alasan) + '</span></span></label>' +
      (j ? '<label class="cek"><input type="checkbox" name="aktif"' + (o.aktif ? ' checked' : '') + '><span><strong>Jadwal aktif</strong><br><span class="kecil redup">Matikan untuk menjeda tanpa menghapus.</span></span></label>' : '') +
      '<p class="galat" role="alert"></p>' +
      '<button class="tombol tombol-primer tombol-penuh" type="submit">' + (j ? 'Simpan perubahan' : 'Simpan jadwal') + '</button>' +
      (j ? '<button class="tombol tombol-bahaya tombol-penuh" type="button" data-aksi="hapus-jadwal" data-id="' + esc(j.id) + '">' + ikon('sampah', 18) + 'Hapus jadwal</button>' : '') +
      '</form>';
    return { judul: j ? 'Ubah jadwal' : 'Tambah jadwal', kembali: '#/auto-catat', nav: 'catat m-auto', html: html };
  };

  BP.saatGanti['jenis-jadwal'] = function (el) {
    var f = el.form, sel = f && f.elements.kategori;
    var lab = document.getElementById('pilih-dompet-label');
    if (lab) lab.textContent = labelDompet(el.value);
    if (sel) BP.gantiJenisKategori(sel, el.value);
  };
  BP.saatGanti['kategori-jadwal'] = function (el) {
    var f = el.form;
    if (f && !f.elements.idJadwal && el.value === PAR.kategori.cicilan) f.elements.ingatkan.checked = true;
  };

  form.jadwal = function (f) {
    galat(f, '');
    var nominal = BP.nilaiUang(f.elements.nominal);
    var jenis = BP.nilaiRadio(f, 'jenis') === 'masuk' ? 'masuk' : 'keluar';
    var kategori = f.elements.kategori.value;
    var nama = f.elements.nama.value.trim().slice(0, 40) || kategori;
    var hari = Math.max(1, Math.min(31, Number(f.elements.hari.value) || 1));
    var mulai = f.elements.mulai.value;
    if (nominal <= 0) return galat(f, 'Masukkan nominal per bulan lebih dari Rp0.', f.elements.nominal);
    if (!H.validISO(mulai)) return galat(f, 'Pilih tanggal mulai yang valid.', f.elements.mulai);
    var dt = d();
    var id = f.elements.idJadwal ? f.elements.idJadwal.value : '';
    var j = id ? dt.jadwal.filter(function (x) { return x.id === id; })[0] : null;
    if (id && !j) { BP.toast('Jadwal tidak ditemukan.'); BP.ganti('#/auto-catat'); return; }
    var dompetId = BP.dompetDariForm(f, 'dompet', j ? j.dompetId : null);
    if (!dompetId) return galat(f, 'Pilih dompet terlebih dahulu.', f.elements.dompet);
    if (!j) { j = { id: BP.uid(), aktif: true }; dt.jadwal.push(j); }
    j.nama = nama; j.jenis = jenis; j.nominal = nominal; j.kategori = kategori; j.hari = hari; j.mulai = mulai; j.dompetId = dompetId;
    j.ingatkan = !!f.elements.ingatkan.checked;
    if (f.elements.aktif) BP.aturJadwalAktif(j, !!f.elements.aktif.checked);
    BP.simpan();
    var tunda = BP.tertunda().filter(function (k) { return k.jadwal.id === j.id; }).length;
    BP.toast(id ? 'Jadwal diperbarui' : 'Jadwal tersimpan' + (tunda ? '. ' + tunda + ' catatan menunggu konfirmasi.' : ''));
    BP.kembali('#/auto-catat');
  };

  aksi['hapus-jadwal'] = function (el) {
    var id = el.getAttribute('data-id');
    var j = d().jadwal.filter(function (x) { return x.id === id; })[0];
    if (!j) return;
    BP.tanya({ judul: 'Hapus jadwal ' + j.nama + '?', isi: 'Catatan yang sudah tercatat dari jadwal ini tetap ada.', ya: 'Hapus jadwal', bahaya: true }).then(function (ok) {
      if (!ok) return;
      var dt = d();
      dt.jadwal = dt.jadwal.filter(function (x) { return x.id !== id; });
      Object.keys(dt.konfirmasi).forEach(function (k) { if (k.indexOf(id + '|') === 0) delete dt.konfirmasi[k]; });
      dt.transaksi.forEach(function (t) { if (t.jadwalId === id) t.jadwalId = null; });
      BP.simpan();
      BP.toast('Jadwal dihapus');
      BP.kembali('#/auto-catat');
    });
  };

  hal['auto-catat/konfirmasi'] = function (q) {
    var k = BP.tertunda().filter(function (x) { return x.kunci === q.k; })[0];
    if (!k) {
      return {
        judul: 'Konfirmasi Auto Catat', kembali: '#/auto-catat', nav: 'catat m-auto',
        html: ui.kosong('centang', 'Tidak ada yang perlu dikonfirmasi', 'Jadwal ini sudah dicatat, dilewati, atau tidak ditemukan.', '<a class="tombol tombol-primer" href="#/auto-catat">Ke Auto Catat</a>')
      };
    }
    var j = k.jadwal;
    var html = '<form class="tumpuk-16 sempit" data-form="konfirmasi" novalidate><input type="hidden" name="kunci" value="' + esc(k.kunci) + '">' +
      '<div class="kartu baris"><span class="ikon-bulat ' + (j.jenis === 'masuk' ? '' : 'merah') + '">' + ikon(BP.ikonKategori(j.kategori, j.jenis), 20) + '</span>' +
        '<div class="isi-penuh tumpuk-4"><strong>' + esc(j.nama) + '</strong><span class="kecil redup">' + esc(j.kategori) + ' · ' + (j.jenis === 'masuk' ? 'Pemasukan' : 'Pengeluaran') + ' · tiap tanggal ' + j.hari + '</span></div></div>' +
      ui.kotakInfo('Periksa nominalnya. Bila bulan ini berbeda (misalnya ada lembur atau potongan), ubah dulu sebelum mencatat.') +
      ui.isianUang({ label: 'Nominal', nama: 'nominal', nilai: j.nominal, wajib: true }) +
      ui.isianTanggal({ label: 'Tanggal', nama: 'tanggal', nilai: k.tanggal }) +
      '<label class="kolom"><span>Catatan (opsional)</span><input class="isian" name="catatan" maxlength="120" value="' + esc(j.nama) + '"></label>' +
      ui.pilihDompet({ nama: 'dompet', label: labelDompet(j.jenis), terpilih: j.dompetId }) +
      '<p class="galat" role="alert"></p>' +
      '<button class="tombol tombol-primer tombol-penuh" type="submit">' + ikon('centang', 20) + 'Konfirmasi dan catat</button>' +
      '<button class="tombol tombol-garis tombol-penuh" type="button" data-aksi="lewati-jadwal" data-kunci="' + esc(k.kunci) + '">Lewati bulan ini</button></form>';
    return { judul: 'Konfirmasi Auto Catat', kembali: '#/auto-catat', nav: 'catat m-auto', html: html };
  };

  form.konfirmasi = function (f) {
    galat(f, '');
    var kunci = f.elements.kunci.value;
    var k = BP.tertunda().filter(function (x) { return x.kunci === kunci; })[0];
    if (!k) { BP.toast('Jadwal ini sudah dikonfirmasi.'); BP.ganti('#/auto-catat'); return; }
    var nominal = BP.nilaiUang(f.elements.nominal), tanggal = f.elements.tanggal.value;
    if (nominal <= 0) return galat(f, 'Masukkan nominal lebih dari Rp0.', f.elements.nominal);
    if (!H.validISO(tanggal)) return galat(f, 'Pilih tanggal yang valid.', f.elements.tanggal);
    var j = k.jadwal;
    var dompetId = BP.dompetDariForm(f, 'dompet', j.dompetId);
    if (!dompetId) return galat(f, 'Pilih dompet terlebih dahulu.', f.elements.dompet);
    var t = { id: BP.uid(), jenis: j.jenis, nominal: nominal, kategori: j.kategori, tanggal: tanggal, catatan: f.elements.catatan.value.trim().slice(0, 120), sumber: 'auto', jadwalId: j.id, splitId: null, zakatId: null, dompetId: dompetId, dibuat: Date.now() };
    d().transaksi.push(t);
    d().konfirmasi[kunci] = { status: 'dikonfirmasi', trxId: t.id };
    BP.simpan();
    if (t.jenis === 'masuk' && BP.diBukuKas(t)) {
      BP.toast(j.nama + ' ' + rp(nominal) + ' tercatat. Ini usulan pembagiannya.');
      BP.ganti('#/alokasi/usulan?trx=' + encodeURIComponent(t.id));
    } else {
      BP.toast(j.nama + ' ' + rp(nominal) + ' tercatat');
      BP.kembali('#/auto-catat');
    }
  };

  aksi['lewati-jadwal'] = function (el) {
    var kunci = el.getAttribute('data-kunci');
    d().konfirmasi[kunci] = { status: 'dilewati', trxId: null };
    BP.simpan();
    BP.toast('Dilewati untuk bulan ini');
    BP.kembali('#/auto-catat');
  };

  /* ================= A-05 · Lainnya ================= */

  hal.lainnya = function () {
    var p = d().profil;
    var inisial = (p.nama || 'B').trim().charAt(0).toUpperCase() || 'B';
    var st = PAR.danaDarurat.status[p.status] || PAR.danaDarurat.status.lajang;
    var html = '<div class="tumpuk-16 sempit">' +
      '<a class="kartu kartu-tautan baris" href="#/profil"><span class="ikon-bulat avatar" aria-hidden="true">' + esc(inisial) + '</span>' +
        '<div class="isi-penuh tumpuk-4"><strong>' + esc(p.nama || 'Profil kamu') + '</strong><span class="kecil redup">' + esc(st.label) + (p.usia ? ' · ' + p.usia + ' tahun' : '') + '</span></div>' +
        '<span class="tautan kecil">Ubah</span></a>' +
      '<h2 class="judul-kecil">Fitur</h2><div class="kartu-daftar">' +
        ui.barisMenu({ href: '#/dompet', ikon: 'dompet', judul: 'Dompet', ket: 'Kelola dompet dan buku kas' }) +
        ui.barisMenu({ href: '#/tujuan', ikon: 'bendera', judul: 'Tujuan', ket: 'Target tabungan dan kalkulator' }) +
        ui.barisMenu({ href: '#/pensiun', ikon: 'celengan', judul: 'Simulasi pensiun', ket: 'Proyeksi setoran sampai usia pensiun' }) +
        ui.barisMenu({ href: '#/split-bill', ikon: 'struk', judul: 'Split bill', ket: 'Bagi tagihan bersama teman' }) +
        ui.barisMenu({ href: '#/tabungan-bersama', ikon: 'pengguna', judul: 'Tabungan bersama', ket: 'Target tabungan bareng teman · Premium' }) +
        ui.barisMenu({ href: '#/academy', ikon: 'buku', judul: 'Academy', ket: 'Artikel literasi keuangan' }) +
        ui.barisMenu({ href: '#/auto-catat', ikon: 'ulang', judul: 'Auto Catat', ket: 'Jadwal gaji, tagihan, dan cicilan' }) +
        ui.barisMenu({ href: '#/ringkasan', ikon: 'grafik', judul: 'Ringkasan bulanan', ket: 'Pengeluaran per kategori' }) +
        ui.barisMenu({ href: '#/tren', ikon: 'batang', judul: 'Tren keuangan', ket: 'Arah 3 sampai 12 bulan dan kalender pengeluaran' }) +
      '</div>' +
      '<h2 class="judul-kecil">Akun & data</h2><div class="kartu-daftar">' +
        ui.barisMenu({ href: '#/pengaturan', ikon: 'pengaturan', judul: 'Pengaturan', ket: 'Tema, Auto Catat, cadangan, hapus data' }) +
        ui.barisMenu({ href: '#/privasi', ikon: 'gembok', judul: 'Kebijakan privasi', ket: 'Cara Budget+ menyimpan datamu' }) +
        ui.barisMenu({ href: '#/acuan', ikon: 'info', judul: 'Sumber angka acuan', ket: 'Nisab, batas OJK, dan kalender Hijriah' }) +
        ui.barisMenu({ href: '#/premium', ikon: 'mahkota', warna: 'emas', judul: 'Budget+ Premium', ket: 'Rp10.000/bulan · sinkronisasi dan fitur bersama' }) +
      '</div>' +
      '<p class="catatan-kaki">Budget+ versi prototipe · Kelompok 6 · acuan per ' + esc(PAR.versi) + '</p></div>';
    return { judul: 'Lainnya', judulAtas: true, nav: 'lainnya', html: html };
  };

  /* ================= A-03 · Profil ================= */

  hal.profil = function () {
    return {
      judul: 'Profil', kembali: '#/lainnya', nav: 'lainnya m-pengaturan',
      html: '<form class="tumpuk-16 sempit" data-form="profil" novalidate>' + formProfil(d().profil) +
        '<p class="galat" role="alert"></p><button class="tombol tombol-primer tombol-penuh" type="submit">Simpan profil</button>' +
        '<p class="catatan-kaki">Tanpa akun dan kata sandi. Profil tersimpan di perangkat ini.</p></form>'
    };
  };

  form.profil = function (f) {
    var p = bacaProfil(f);
    if (!p) return false;
    Object.assign(d().profil, p);
    BP.simpan();
    BP.toast('Profil diperbarui');
    BP.kembali('#/lainnya');
  };

  /* ================= A-06 · Pengaturan ================= */

  hal.pengaturan = function () {
    var dt = d(), pg = dt.pengaturan, ef = BP.temaEfektif(), tc = pg.terakhirCadang;
    var html = '<div class="tumpuk-16 sempit">' +
      '<section class="tumpuk-8"><h2 class="judul-kecil">Tampilan</h2><div class="kartu tumpuk">' +
        '<div class="baris"><span class="ikon-bulat">' + ikon('tema', 20) + '</span><div class="isi-penuh tumpuk-4"><strong id="labelTema">Tema</strong>' +
          '<span class="kecil redup">' + (pg.tema === 'otomatis' ? 'Mengikuti perangkat (sekarang ' + (ef === 'gelap' ? 'gelap' : 'terang') + ')' : 'Dipilih manual') + '</span></div></div>' +
        '<div class="segmen latar" role="radiogroup" aria-labelledby="labelTema">' + ui.radioSegmen('tema', [['terang', 'Terang'], ['gelap', 'Gelap']], ef, 'tema') + '</div>' +
        '<div class="baris-antara"><label for="temaOtomatis">Ikuti tema perangkat</label>' + ui.sakelar('temaOtomatis', pg.tema === 'otomatis', 'Ikuti tema perangkat', 'tema-otomatis') + '</div>' +
      '</div></section>' +
      '<section class="tumpuk-8"><h2 class="judul-kecil">Auto Catat dan pengingat</h2><div class="kartu-daftar">' +
        ui.barisMenuSakelar({ id: 'sAuto', ikon: 'ulang', judul: 'Auto Catat', ket: 'Jadwal rutin menunggu konfirmasimu tiap jatuh tanggal', nyala: pg.autoCatat, ganti: 'set-autoCatat' }) +
        ui.barisMenuSakelar({ id: 'sHarian', ikon: 'jam', judul: 'Pengingat harian', ket: 'Setelah pukul ' + PAR.pengingatHarian.jam + '.00 bila belum ada catatan hari itu', nyala: pg.pengingatHarian, ganti: 'set-pengingatHarian' }) +
        ui.barisMenuSakelar({ id: 'sCadang', ikon: 'unduh', judul: 'Pengingat cadangan', ket: 'Tiap ' + PAR.cadangan.pengingatHari + ' hari sejak cadangan terakhir', nyala: pg.pengingatCadangan, ganti: 'set-pengingatCadangan' }) +
        ui.barisMenu({ href: '#/auto-catat', ikon: 'kalender', judul: 'Kelola jadwal Auto Catat', ket: dt.jadwal.length + ' jadwal' }) +
      '</div><p class="kecil redup">Pengingat tampil di Beranda saat aplikasi dibuka.</p></section>' +
      '<section class="tumpuk-8"><h2 class="judul-kecil">Data</h2><div class="kartu-daftar">' +
        ui.barisMenu({ aksi: 'cadangkan', ikon: 'unduh', judul: 'Cadangkan data', ket: tc ? 'Terakhir ' + H.formatTanggal(tc, 'sedang') : 'Belum pernah dicadangkan' }) +
        ui.barisMenu({ aksi: 'pulihkan', ikon: 'unggah', judul: 'Pulihkan dari cadangan', ket: 'Pilih berkas budgetplus-cadangan-….json' }) +
        (pg.contoh ? ui.barisMenu({ aksi: 'pakai-contoh', ikon: 'ulang', judul: 'Muat ulang data contoh', ket: 'Catatan setahun milik Rafa, sampai hari ini' })
          : !dt.transaksi.length ? ui.barisMenu({ aksi: 'pakai-contoh', ikon: 'dokumen', judul: 'Isi data contoh', ket: 'Coba semua fitur dengan catatan contoh' }) : '') +
        ui.barisMenu({ aksi: 'hapus-semua', ikon: 'sampah', warna: 'merah', judul: 'Hapus seluruh data', ket: 'Menghapus semua catatan di perangkat ini' }) +
      '</div><p class="kecil redup">Tersimpan di browser ini: ' + BP.dompetAda().length + ' dompet, ' + dt.transaksi.length + ' transaksi, ' + dt.pindah.length + ' pindah saldo, ' +
        dt.tujuan.length + ' tujuan, ' + dt.jadwal.length + ' jadwal, ' + dt.zakat.riwayat.length + ' catatan zakat.' +
        (BP.penyimpananOk ? '' : ' <strong class="merah">Penyimpanan browser tidak tersedia.</strong>') + '</p></section>' +
      '<section class="tumpuk-8"><h2 class="judul-kecil">Tentang</h2><div class="kartu-daftar">' +
        ui.barisMenu({ href: '#/profil', ikon: 'profil', judul: 'Profil', ket: 'Nama, usia, status, anggota keluarga' }) +
        ui.barisMenu({ href: '#/privasi', ikon: 'gembok', judul: 'Kebijakan privasi' }) +
        ui.barisMenu({ href: '#/acuan', ikon: 'info', judul: 'Sumber angka acuan', ket: 'Versi ' + esc(PAR.versi) }) +
      '</div></section></div>';
    return { judul: 'Pengaturan', kembali: '#/lainnya', nav: 'lainnya m-pengaturan', html: html };
  };

  function fokusKembali(pemilih) {
    setTimeout(function () { var el = document.querySelector(pemilih); if (el) el.focus(); }, 0);
  }

  BP.saatGanti.tema = function (el) {
    BP.gantiTema(el.value === 'gelap' ? 'gelap' : 'terang', BP.titikDari(el.closest('label') || el), function () {
      fokusKembali('input[name="tema"]:checked');
    });
  };
  BP.saatGanti['tema-otomatis'] = function (el) {
    BP.gantiTema(el.checked ? 'otomatis' : BP.temaEfektif(), BP.titikDari(el.closest('.sakelar') || el), function () {
      fokusKembali('#temaOtomatis');
    });
  };
  ['autoCatat', 'pengingatHarian', 'pengingatCadangan'].forEach(function (kunci) {
    BP.saatGanti['set-' + kunci] = function (el) {
      if (kunci === 'autoCatat') BP.aturAutoCatat(!!el.checked);
      else d().pengaturan[kunci] = !!el.checked;
      BP.simpan();
      BP.toast(el.checked ? 'Dinyalakan' : 'Dimatikan');
    };
  });

  aksi['hapus-semua'] = function () {
    BP.tanya({
      judul: 'Hapus seluruh data?',
      isi: 'Semua catatan di perangkat ini akan dihapus permanen. Cadangkan dulu bila ingin menyimpannya.',
      ya: 'Hapus permanen', bahaya: true, ketik: 'HAPUS'
    }).then(function (ok) {
      if (!ok) return;
      drafCatat = null;
      BP.hapusSemua();
      BP.terapkanTema();
      BP.toast('Seluruh data dihapus');
      BP.ganti('#/awal');
    });
  };

  /* ================= A-07 · Kebijakan privasi ================= */

  hal.privasi = function () {
    var selesai = d().profil.selesai;
    var bagian = [
      ['Data apa yang dicatat?', 'Profil (nama panggilan, usia, rencana usia pensiun, status, jumlah anggota keluarga), dompet dan saldonya, transaksi, pindah saldo, tujuan tabungan, jadwal Auto Catat, setoran dana darurat, split bill, dan riwayat zakat. Semuanya berasal dari isianmu sendiri.'],
      ['Apakah Budget+ terhubung ke rekening?', 'Tidak. Budget+ tidak memegang dana, tidak terhubung ke bank atau e-wallet, dan tidak menyarankan produk investasi. Saldo dompet diisi dan disesuaikan sendiri olehmu.'],
      ['Di mana data disimpan?', 'Hanya di browser perangkat ini. Pada paket gratis, data tidak dikirim ke server mana pun, tidak dibagikan, dan tidak dijual. Budget+ versi web juga tidak memakai iklan atau alat pelacak.'],
      ['Apa yang tidak pernah kami minta?', 'Nomor rekening, PIN, kata sandi, OTP, atau akses ke SMS bank. Bila ada yang meminta data itu atas nama Budget+, abaikan.'],
      ['Seberapa akurat hasil hitungan?', 'Hasil zakat, alokasi, dana darurat, dan simulasi pensiun adalah perkiraan dari data yang kamu catat, bukan nasihat investasi atau fatwa.'],
      ['Bagaimana dengan Budget+ Premium?', 'Premium menyimpan data di server agar bisa disinkronkan antarperangkat dan dipakai di fitur bersama. Ketentuannya dijelaskan terpisah sebelum kamu berlangganan.'],
      ['Bagaimana menghapus data?', 'Buka Pengaturan, lalu pilih Hapus seluruh data. Cadangkan dulu bila ingin menyimpannya. Menghapus data browser untuk situs ini juga menghapus catatanmu.']
    ];
    var surel = PAR.kontak.surel;
    var html = '<article class="artikel sempit">' +
      '<p class="redup">Ringkasan dalam bahasa sederhana. Berlaku untuk paket gratis Budget+ (versi prototipe, Desember 2026).</p>' +
      bagian.map(function (b) { return '<h2 class="sub">' + esc(b[0]) + '</h2><p>' + esc(b[1]) + '</p>'; }).join('') +
      '<h2 class="sub">Kontak pengaduan</h2><p>Kirim keluhan atau pertanyaan ke <a href="mailto:' + esc(surel) + '?subject=' + encodeURIComponent('Budget+: pertanyaan atau pengaduan') + '">' + esc(surel) + '</a>, dikelola ' + esc(PAR.kontak.nama) + '.</p>' +
      '</article>';
    return { judul: 'Kebijakan privasi', kembali: selesai ? '#/lainnya' : '#/awal?l=2', nav: 'lainnya m-privasi', tanpaNav: !selesai, layarPenuh: !selesai, html: html };
  };

  /* ================= Sumber angka acuan ================= */

  hal.acuan = function () {
    var z = PAR.zakat, ak = PAR.arusKas, uq = H.dukungUmmAlQura();
    var jf = H.jadwalFitrah(BP.hariIni());
    function baris(judul, nilai, sumber) {
      return '<div class="kartu tumpuk-4"><span class="label redup">' + esc(judul) + '</span><strong>' + nilai + '</strong>' + (sumber ? '<span class="kecil redup">' + esc(sumber) + '</span>' : '') + '</div>';
    }
    var st = PAR.danaDarurat.status;
    var html = '<div class="tumpuk sempit">' +
      '<p class="redup">Angka acuan yang dipakai Budget+ beserta sumbernya. Angkanya bisa berubah bila lembaganya menerbitkan ketentuan baru.</p>' +
      '<div class="judul-bagian"><h2>Zakat</h2></div>' +
      baris('Nisab zakat penghasilan', rp(z.nisabBulanan) + ' per bulan · ' + rp(z.nisabTahunan) + ' per tahun', z.sumberNisab) +
      baris('Tarif zakat penghasilan dan simpanan', H.formatPersen(z.tarif, 1), z.dasarPenghasilan) +
      baris('Pembanding emas 24 karat', 'Sekitar ' + rp(z.pembanding24Karat.nilaiBulanan) + ' per bulan', z.pembanding24Karat.keterangan + ' Sumber: ' + z.pembanding24Karat.sumber + '.') +
      baris('Zakat fitrah', rp(z.fitrahPerJiwa) + ' per jiwa', z.sumberFitrah) +
      baris('Kalender Hijriah', 'Umm al-Qura' + (uq ? '' : ' (browser ini memakai perkiraan tabular)'), 'Haul simpanan dihitung satu tahun Hijriah (354 atau 355 hari).') +
      baris('Idulfitri ' + jf.tahunHijriah + ' H', H.formatTanggal(jf.idulfitri, 'panjang'), jf.keterangan) +
      '<div class="judul-bagian"><h2>Budget</h2></div>' +
      baris('Batas sehat arus kas', 'Konsumsi maks. ' + H.formatPersen(ak.batas.konsumsiMaks) + ' · cicilan maks. ' + H.formatPersen(ak.batas.cicilanMaks) + ' · tabungan min. ' + H.formatPersen(ak.batas.tabunganMin), ak.sumberBatas) +
      baris('Rata-rata nasional (pembanding)', 'Konsumsi ' + H.formatPersen(ak.rataNasional.konsumsi, 1) + ' · cicilan ' + H.formatPersen(ak.rataNasional.cicilan, 1) + ' · tabungan ' + H.formatPersen(ak.rataNasional.tabungan, 1), ak.rataNasional.sumber + '. ' + ak.rataNasional.catatan) +
      baris('Usulan alokasi', PAR.alokasi.pos.map(function (p) { return p.label + ' ' + H.formatPersen(p.persen); }).join(' · '), PAR.alokasi.sumber) +
      baris('Target dana darurat', Object.keys(st).map(function (k) { return st[k].label + ': ' + st[k].teks; }).join('<br>'), PAR.danaDarurat.sumber) +
      baris('Pengingat cicilan', PAR.cicilan.pengingatHariSebelum + ' hari sebelum jatuh tempo', PAR.cicilan.alasan) +
      '<p class="catatan-kaki">Versi acuan: ' + esc(PAR.versi) + '</p></div>';
    return { judul: 'Sumber angka acuan', kembali: '#/lainnya', nav: 'lainnya m-acuan', html: html };
  };

  /* ================= E-06 · Budget+ Premium ================= */

  hal.premium = function () {
    var fitur = [
      ['pengguna', 'Akun dan sinkronisasi', 'Data yang sama di ponsel dan laptop.'],
      ['unggah', 'Cadangan otomatis', 'Catatan aman walau ponsel hilang atau rusak.'],
      ['celengan', 'Tabungan bersama', 'Kumpulkan target bareng teman atau keluarga.'],
      ['struk', 'Split bill bersama', 'Tagihan terkirim ke teman, status lunas tersinkron.'],
      ['lonceng', 'Notifikasi anggota', 'Kabar saat anggota menyetor atau melunasi.']
    ];
    var html = '<div class="tumpuk-16 sempit">' +
      '<div class="kartu tumpuk-8 tengah" style="align-items:center"><span class="ikon-kotak emas">' + ikon('mahkota', 26) + '</span>' +
        '<h2>Atur uang bareng teman, datamu aman di semua perangkat</h2>' +
        '<div><span class="harga angka">Rp10.000</span><span class="redup">/bulan</span></div>' +
        '<p class="kecil redup">Satu paket bulanan, tanpa iklan.</p></div>' +
      '<section class="kartu tumpuk-16"><h2>Yang kamu dapat</h2>' + fitur.map(function (f) { return poin(f[0], f[1], f[2]); }).join('') + '</section>' +
      ui.kotakInfo('Akad ijarah: kamu membayar ujrah (upah) Rp10.000 per bulan atas layanan Premium. Fitur inti dan kalkulator zakat tetap gratis.', 'emas') +
      '<p class="kecil redup">Diperpanjang otomatis tiap bulan, dengan pengingat sebelum penagihan. Berhenti kapan saja; Premium tetap aktif sampai akhir masa langganan.</p>' +
      '<button type="button" class="tombol tombol-emas tombol-penuh" data-aksi="premium">Berlangganan</button>' +
      '<p class="catatan-kaki">Versi prototipe: pembayaran belum aktif dan tidak ada uang yang ditarik.</p></div>';
    return { judul: 'Budget+ Premium', kembali: '#/lainnya', nav: 'lainnya m-premium', html: html };
  };

  aksi.premium = function () {
    BP.tanya({
      judul: 'Premium belum tersedia',
      isi: 'Ini versi prototipe Budget+. Langganan Premium dibuka setelah layanan server siap. Semua fitur gratis tetap bisa dipakai.',
      ya: 'Mengerti', tidak: 'Tutup'
    });
  };

  /* ================= Halaman tidak ditemukan ================= */

  hal.tidakAda = function () {
    return {
      judul: 'Halaman tidak ditemukan', kembali: '#/beranda', nav: '',
      html: ui.kosong('peringatan', 'Halaman tidak ditemukan', 'Tautan ini tidak ada di Budget+.', '<a class="tombol tombol-primer" href="#/beranda">Ke Beranda</a>')
    };
  };
})();
