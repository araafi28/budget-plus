/*
 * Budget+ · layar bagian C, D, dan E
 * Budget (cek arus kas, usulan alokasi, dana darurat), Zakat, Simulasi pensiun,
 * Academy, Split bill, dan Tabungan bersama (Premium).
 */
(function () {
  'use strict';

  var BP = window.BP, H = BP.H, PAR = BP.PAR, ikon = BP.ikon, ui = BP.ui, esc = BP.esc;
  var rp = H.formatRupiah;
  var hal = BP.halaman, aksi = BP.aksi, form = BP.form;
  var galat = BP.galat;

  function d() { return BP.data; }

  function bawaanPersen() {
    var o = {};
    PAR.alokasi.pos.forEach(function (p) { o[p.kunci] = p.persen; });
    return o;
  }

  function rincian(baris) {
    return '<dl class="rincian">' + baris.map(function (b) { return '<dt>' + b[0] + '</dt><dd class="angka">' + b[1] + '</dd>'; }).join('') + '</dl>';
  }

  /* ================= C · Budget (hub dengan tiga tab) ================= */

  var TAB_BUDGET = [['arus-kas', 'Arus kas', 'm-arus'], ['alokasi', 'Alokasi', 'm-alokasi'], ['dana-darurat', 'Dana darurat', 'm-darurat']];

  hal.budget = function (q) {
    var tab = TAB_BUDGET.filter(function (t) { return t[0] === q.tab; })[0] || TAB_BUDGET[0];
    var isi = tab[0] === 'alokasi' ? tabAlokasi() : tab[0] === 'dana-darurat' ? tabDanaDarurat() : tabArusKas(q);
    var html = '<div class="tumpuk-16"><nav class="segmen" aria-label="Bagian Budget">' + TAB_BUDGET.map(function (t) {
      return '<a href="#/budget?tab=' + t[0] + '"' + (t[0] === tab[0] ? ' aria-current="page"' : '') + '>' + t[1] + '</a>';
    }).join('') + '</nav>' + isi + '</div>';
    return { judul: 'Budget', judulAtas: true, nav: 'budget ' + tab[2], html: html };
  };

  /* ----- C-01 · Cek kesehatan arus kas ----- */

  function barisBatang(x) {
    var lebar = Math.min(1, x.porsi) * 100, batas = x.batas * 100;
    var aturan = (x.arah === 'maks' ? 'Batas sehat maks. ' : 'Batas sehat min. ') + H.formatPersen(x.batas);
    return '<div class="tumpuk-8">' +
      '<div class="baris-antara"><strong>' + x.label + '</strong>' + (x.masalah ? ui.pil(x.status, 'merah') : ui.pil('Sehat')) + '</div>' +
      '<div class="batang' + (x.masalah ? ' masalah' : '') + '" role="img" aria-label="' + esc(x.label + ' ' + H.formatPersen(x.porsi, 1) + ' dari pendapatan. ' + aturan + '. Status ' + x.status) + '">' +
        '<span style="width:' + lebar.toFixed(1) + '%"></span><i class="batas" style="left:calc(' + batas + '% - 1px)"></i></div>' +
      '<div class="baris-antara kecil"><span><strong class="angka">' + H.formatPersen(x.porsi, 1) + '</strong> <span class="redup">· ' + rp(x.nominal) + '</span></span><span class="redup">' + aturan + '</span></div>' +
      '<span class="kecil redup">Rata-rata nasional ' + H.formatPersen(x.rata, 1) + '</span></div>';
  }

  function tabArusKas(q) {
    var bulan = ui.bulanDariQuery(q);
    var trxBk = BP.trxBukuKas();
    var ak = H.arusKas(trxBk, bulan);
    var rn = PAR.arusKas.rataNasional;
    var html = ui.pilihBulan('budget', bulan, 'tab=arus-kas');
    if (!ak.adaPendapatan) {
      // Awal bulan sebelum gajian: tawarkan bulan terakhir yang ada pemasukannya.
      var bAda = trxBk.map(function (t) { return t.jenis === 'masuk' ? t.tanggal.slice(0, 7) : ''; }).filter(function (b) { return b && b < bulan; }).sort().pop();
      return html + '<div class="kartu">' + ui.kosong('grafik', 'Belum ada pemasukan di ' + H.namaBulan(bulan),
        'Cek arus kas membandingkan pengeluaran dengan pemasukan. Catat pemasukan bulan ini dulu.' + (ak.totalKeluar ? ' Pengeluaran tercatat: ' + rp(ak.totalKeluar) + '.' : ''),
        '<div class="baris" style="flex-wrap:wrap;justify-content:center"><a class="tombol tombol-primer" href="#/catat?jenis=masuk">Catat pemasukan</a>' +
          (bAda ? '<a class="tombol tombol-garis" href="#/budget?tab=arus-kas&bulan=' + bAda + '">Lihat ' + H.namaBulan(bAda) + '</a>' : '') + '</div>') + '</div>';
    }
    var konsumsi = ak.pos[0], cicilan = ak.pos[1], tabungan = ak.pos[2];
    var saran = [];
    if (ak.defisit) saran.push('Pengeluaran melebihi pemasukan sebesar <strong>' + rp(-ak.sisa) + '</strong>. Tunda belanja yang bisa ditunda dan hindari menutupnya dengan utang baru.');
    if (konsumsi.masalah) {
      var besar = H.ringkasBulan(trxBk, bulan).kategori.filter(function (k) { return k.nama !== PAR.kategori.cicilan && k.nama !== PAR.kategori.zakatInfak; })[0];
      saran.push('Konsumsi di atas ' + H.formatPersen(konsumsi.batas) + '. ' + (besar ? 'Pos terbesar: <strong>' + esc(besar.nama) + ' ' + rp(besar.nominal) + '</strong>. Coba kurangi di sini dulu.' : ''));
    }
    if (cicilan.masalah) saran.push('Cicilan di atas ' + H.formatPersen(cicilan.batas) + ' pendapatan. Hindari menambah cicilan baru dan dahulukan pelunasan. ' + esc(PAR.cicilan.alasan));
    if (tabungan.masalah && !ak.defisit) saran.push('Sisa untuk ditabung di bawah ' + H.formatPersen(tabungan.batas) + '. Sisihkan di awal bulan lewat <a href="#/budget?tab=alokasi">usulan alokasi</a>, bukan dari sisa belanja.');
    if (!saran.length) saran.push('Ketiga pos dalam batas sehat. Sisa <strong>' + rp(ak.sisa) + '</strong> bisa diarahkan ke dana darurat dan pensiun.');

    var kartuAtas = '<div class="kartu tumpuk-8"><span class="label redup">Pendapatan ' + H.namaBulan(bulan) + '</span>' +
      ui.besar(rp(ak.pendapatan)) +
      '<div class="baris" style="gap:8px;flex-wrap:wrap">' +
        (ak.jumlahMasalah ? ui.pil(ak.jumlahMasalah + ' pos perlu perhatian', 'merah') : ui.pil('Arus kas sehat')) +
        (ak.defisit ? ui.pil('Defisit ' + rp(-ak.sisa), 'merah') : ui.pil('Sisa ' + rp(ak.sisa), 'netral')) +
      '</div></div>';
    var kartuBatang = '<div class="kartu tumpuk-16"><h2>Porsi dari pendapatan</h2><div class="daftar-batang">' + ak.pos.map(barisBatang).join('') + '</div>' +
      '<p class="kecil redup">Garis tegak pada batang menandai batas sehat OJK.' + (ak.zakatInfak ? ' Zakat & infak (' + rp(ak.zakatInfak) + ') tidak dihitung sebagai konsumsi.' : '') + '</p></div>';
    var kartuSaran = '<div class="kartu tumpuk-8"><h2>Saran</h2>' + saran.map(function (s) { return '<p>' + s + '</p>'; }).join('') + '</div>';
    var tabel = '<div class="kartu"><table class="tabel"><caption class="sr">Tabel porsi arus kas ' + H.namaBulan(bulan) + '</caption>' +
      '<thead><tr><th scope="col">Pos</th><th scope="col">Nominal</th><th scope="col">Porsi</th><th scope="col">Batas OJK</th><th scope="col">Rata-rata BI</th></tr></thead><tbody>' +
      ak.pos.map(function (x) {
        return '<tr><th scope="row" style="font-weight:600;color:inherit">' + x.label + '</th><td>' + rp(x.nominal) + '</td><td>' + H.formatPersen(x.porsi, 1) + '</td><td>' + (x.arah === 'maks' ? '≤ ' : '≥ ') + H.formatPersen(x.batas) + '</td><td>' + H.formatPersen(x.rata, 1) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    var sumber = '<p class="kecil redup">' + (BP.dompetAda().length > 1 ? 'Dihitung dari dompet buku kas. ' : '') + 'Batas: ' + esc(PAR.arusKas.sumberBatas) + ' Rata-rata nasional: ' + esc(rn.sumber) + '. ' + esc(rn.catatan) + '</p>';
    return html + '<div class="dua-kolom"><div class="tumpuk-16">' + kartuAtas + kartuBatang + '</div><div class="tumpuk-16">' + kartuSaran + tabel + sumber + ui.disclaimer() + '</div></div>';
  }

  /* ----- C-02 · Usulan alokasi ----- */

  var TEKS_POS = PAR.alokasi.pos.length + ' pos';

  // Pembagian satu pemasukan. Nisab dilihat dari seluruh penghasilan bulan itu, sama dengan halaman Zakat.
  function bagiPemasukan(nominal, persen, bulan) {
    return H.alokasi(nominal, persen, BP.penghasilanBulan(bulan), bulan);
  }

  function totalPos(daftarAlokasi, bulan) {
    var UKURAN = ['nominal', 'zakat', 'zakatPenuh', 'kurangZakat', 'infak'], total = 0;
    var pos = PAR.alokasi.pos.map(function (p) {
      var x = { kunci: p.kunci, label: p.label, warna: p.warna, ket: p.ket, wajibZakat: false };
      UKURAN.forEach(function (u) { x[u] = 0; });
      return x;
    });
    daftarAlokasi.forEach(function (a) {
      bagiPemasukan(a.pendapatan, a.persen, bulan).forEach(function (p, i) {
        UKURAN.forEach(function (u) { pos[i][u] += p[u] || 0; });
        if (p.wajibZakat) pos[i].wajibZakat = true;
      });
      total += a.pendapatan;
    });
    pos.forEach(function (x) { x.persen = total ? x.nominal / total : 0; });
    return { pos: pos, total: total };
  }

  function tabAlokasi() {
    var dt = d(), kini = BP.hariIni(), bIni = kini.slice(0, 7);
    var batas = H.tambahBulan(bIni, -2) + '-01';
    // Robo budgeting hanya membagi pemasukan di dompet buku kas.
    var masuk = BP.trxBukuKas().filter(function (t) { return t.jenis === 'masuk' && t.tanggal >= batas; }).sort(BP.urutTrx);
    var html = '';
    // Bulan pemasukan yang dibagi. Kosong bila pemasukannya sekarang di dompet luar buku kas.
    function bulanAlokasi(a) { var t = BP.cariTrx(a.trxId); return t && t.jenis === 'masuk' && BP.diBukuKas(t) ? t.tanggal.slice(0, 7) : ''; }
    function alokasiBulan(b) { return dt.alokasi.filter(function (a) { return bulanAlokasi(a) === b; }); }
    var bulanTampil = bIni, bulanIni = alokasiBulan(bIni);
    if (!bulanIni.length) {
      // Bulan ini belum ada pemasukan yang dibagi: tampilkan pembagian bulan terakhir yang ada.
      var terakhir = dt.alokasi.map(bulanAlokasi).filter(Boolean).sort().pop();
      if (terakhir) { bulanTampil = terakhir; bulanIni = alokasiBulan(terakhir); }
    }
    if (bulanIni.length) {
      var tp = totalPos(bulanIni, bulanTampil);
      html += '<div class="dua-kolom"><div class="kartu tumpuk-16"><div class="tumpuk-4"><h2>Pembagian ' + H.namaBulan(bulanTampil) + '</h2><span class="kecil redup">' +
        (bulanTampil === bIni ? 'Dari ' + bulanIni.length + ' pemasukan yang sudah disetujui' : 'Pembagian terakhir. Bulan ini belum ada pemasukan yang dibagi.') + '</span></div>' +
        ui.donat(tp.pos, tp.total, 'disetujui') + '</div><div class="kartu">' + ui.legendaAlokasi(tp.pos) + '</div></div>';
    }
    html += '<section class="tumpuk-8"><div class="judul-bagian"><h2>Pemasukan 3 bulan terakhir</h2></div>';
    if (!masuk.length) {
      html += '<div class="kartu">' + ui.kosong('budget', 'Belum ada pemasukan', 'Catat pemasukan untuk mendapatkan usulan pembagian ke ' + TEKS_POS + '.', '<a class="tombol tombol-primer" href="#/catat?jenis=masuk">Catat pemasukan</a>') + '</div>';
    } else {
      html += '<div class="kartu-daftar">' + masuk.map(function (t) {
        var al = BP.alokasiUntuk(t.id);
        return ui.barisMenu({
          href: '#/alokasi/usulan?trx=' + encodeURIComponent(t.id), ikon: BP.ikonKategori(t.kategori, 'masuk'),
          judul: rp(t.nominal) + ' · ' + (t.catatan || t.kategori), ket: H.formatTanggal(t.tanggal, 'sedang'),
          kanan: al ? ui.pil('Sudah dibagi') : ui.pil('Belum dibagi', 'emas')
        });
      }).join('') + '</div>';
    }
    html += '</section>' + ui.kotakInfo('Setiap pemasukan dibagi ke ' + TEKS_POS + ': ' + PAR.alokasi.pos.map(function (p) { return p.label.toLowerCase() + ' ' + H.formatPersen(p.persen); }).join(', ') + '. Kebutuhan sudah termasuk cicilan. Persentase bisa diubah per pemasukan.', '', 'budget');
    return html;
  }

  function langkahLanjut(t, pos) {
    var bulan = t.tanggal.slice(0, 7), z = BP.zakatBulan(bulan);
    var nDD = pos[1].nominal, nP = pos[2].nominal;
    // Dana darurat dan pensiun yang ditautkan ke dompet: langsung catat pindah dari dompet pemasukan ini.
    var dt = d(), dari = BP.dompetBisaDipakai(t.dompetId) ? '&dari=' + encodeURIComponent(t.dompetId) : '';
    var wDD = BP.dompetBisaDipakai(dt.danaDarurat.dompetId) ? dt.danaDarurat.dompetId : null;
    var wP = BP.dompetBisaDipakai(dt.pensiun.dompetId) ? dt.pensiun.dompetId : null;
    // Pos yang jatahnya Rp0 tidak punya langkah lanjutan.
    var item = [];
    if (nDD > 0) {
      item.push(wDD ? ui.barisMenu({ href: '#/pindah?ke=' + encodeURIComponent(wDD) + dari + '&nominal=' + nDD, ikon: 'perisai', judul: 'Sisihkan ke dana darurat', ket: esc(rp(nDD) + ' ke ' + BP.namaDompet(wDD)) })
        : ui.barisMenu({ href: '#/dana-darurat/setoran?jenis=setor&nominal=' + nDD, ikon: 'perisai', judul: 'Catat setoran dana darurat', ket: rp(nDD) + ' ke tabungan dana darurat' }));
    }
    if (z.wajib) {
      item.push(ui.barisMenu({
        href: '#/zakat?tab=penghasilan&bulan=' + bulan, ikon: 'zakat', warna: 'emas',
        judul: z.lunas ? 'Zakat penghasilan sudah dibayar' : z.kurang < z.zakat ? 'Bayar kekurangan zakat penghasilan' : 'Tunaikan zakat penghasilan',
        ket: rp(z.lunas ? z.zakat : z.kurang) + ' untuk ' + H.namaBulan(bulan)
      }));
    }
    if (nP > 0) {
      item.push(wP ? ui.barisMenu({ href: '#/pindah?ke=' + encodeURIComponent(wP) + dari + '&nominal=' + nP, ikon: 'celengan', judul: 'Sisihkan untuk pensiun', ket: esc(rp(nP) + ' ke ' + BP.namaDompet(wP)) })
        : ui.barisMenu({ href: '#/pensiun?setoran=' + nP, ikon: 'celengan', judul: 'Simulasikan setoran pensiun', ket: rp(nP) + ' per bulan sampai usia pensiun' }));
    }
    return item.length ? '<section class="tumpuk-8"><div class="judul-bagian"><h2>Langkah berikutnya</h2></div><div class="kartu-daftar">' + item.join('') + '</div></section>' : '';
  }

  // Penjelasan zakat di usulan alokasi: belum wajib, sudah tertutup pos Zakat & infak, atau posnya kurang.
  function kotakZakatPos(zp, bulan) {
    var total = BP.penghasilanBulan(bulan), nisab = rp(H.nisabPada(bulan).bulanan);
    if (!zp.wajibZakat) {
      return ui.kotakInfo('Penghasilan ' + H.namaBulan(bulan) + ' (' + rp(total) + ') di bawah nisab ' + nisab + ' per bulan, jadi pos Zakat & infak dipakai untuk infak dan sedekah.', 'emas', 'zakat');
    }
    var awal = 'Penghasilan ' + H.namaBulan(bulan) + ' (' + rp(total) + ') mencapai nisab ' + nisab + '. Zakat penghasilan ' + BP.teksTarifZakat() + ' dari pemasukan ini ' + rp(zp.zakatPenuh);
    if (zp.kurangZakat > 0) {
      return ui.kotakInfo(awal + ', tetapi pos Zakat & infak hanya ' + rp(zp.nominal) + '. Naikkan pos ini ke minimal ' + H.formatPersen(Math.ceil(PAR.zakat.tarif * 100) / 100) + ', atau ambil kekurangan ' + rp(zp.kurangZakat) + ' dari pos lain.', 'peringatan');
    }
    return ui.kotakInfo(awal + ' dan sudah termasuk di pos Zakat & infak.', 'emas', 'zakat');
  }

  hal['alokasi/usulan'] = function (q) {
    var t = BP.cariTrx(q.trx);
    if (!t || t.jenis !== 'masuk') return ui.tidakDitemukan('Pemasukan tidak ditemukan', 'Pilih pemasukan dari daftar alokasi.', '#/budget?tab=alokasi', 'Lihat daftar pemasukan', 'budget m-alokasi');
    var al = BP.alokasiUntuk(t.id);
    var pos = bagiPemasukan(t.nominal, al ? al.persen : bawaanPersen(), t.tanggal.slice(0, 7));
    var luar = !BP.diBukuKas(t);
    var tombol = luar && !al ? ui.kotakInfo('Pemasukan ini masuk ke ' + esc(BP.namaDompet(t.dompetId)) + ', dompet di luar buku kas, jadi tidak dibagi ke ' + TEKS_POS + '.', 'peringatan')
      : al
      ? '<a class="tombol tombol-garis tombol-penuh" href="#/alokasi/ubah?trx=' + encodeURIComponent(t.id) + '">Ubah persentase</a>'
      : '<button type="button" class="tombol tombol-primer tombol-penuh" data-aksi="setujui-alokasi" data-trx="' + esc(t.id) + '">' + ikon('centang', 20) + 'Setujui pembagian</button>' +
        '<a class="tombol tombol-garis tombol-penuh" href="#/alokasi/ubah?trx=' + encodeURIComponent(t.id) + '">Ubah persentase</a>' +
        '<a class="tombol tombol-lembut tombol-penuh" href="#/beranda" data-aksi="kembali">Nanti saja</a>';
    var html = '<div class="dua-kolom"><div class="tumpuk-16">' +
      '<div class="kartu tumpuk-16"><div class="tumpuk-4"><div class="baris-antara"><span class="label redup">Pendapatan</span>' +
        (al ? ui.pil('Disetujui ' + H.formatTanggal(al.disetujui, 'pendek')) : ui.pil('Usulan', 'emas')) + '</div>' + ui.besar(rp(t.nominal)) +
        '<span class="kecil redup">' + esc(t.catatan || t.kategori) + ' · ' + H.formatTanggal(t.tanggal, 'sedang') + '</span></div>' +
        ui.donat(pos, t.nominal, TEKS_POS) + '</div>' +
      '<div class="kartu">' + ui.legendaAlokasi(pos) + '</div>' +
      '</div><div class="tumpuk-16">' +
        kotakZakatPos(pos[3], t.tanggal.slice(0, 7)) +
        '<div class="tumpuk">' + tombol + '</div>' +
        (al ? langkahLanjut(t, pos) : '') +
        ui.disclaimer('Uangnya tetap di rekeningmu; Budget+ tidak memindahkan dana.') +
      '</div></div>';
    return { judul: 'Usulan alokasi', kembali: '#/budget?tab=alokasi', nav: 'budget m-alokasi', html: html };
  };

  aksi['setujui-alokasi'] = function (el) {
    var id = el.getAttribute('data-trx'), t = BP.cariTrx(id);
    if (!t) return;
    if (!BP.alokasiUntuk(id)) d().alokasi.push({ id: BP.uid(), trxId: id, pendapatan: t.nominal, persen: bawaanPersen(), disetujui: BP.hariIni() });
    BP.simpan();
    BP.toast('Pembagian disetujui', 'centang');
    BP.renderUlang();
  };

  hal['alokasi/ubah'] = function (q) {
    var t = BP.cariTrx(q.trx);
    if (!t || t.jenis !== 'masuk') return ui.tidakDitemukan('Pemasukan tidak ditemukan', 'Pilih pemasukan dari daftar alokasi.', '#/budget?tab=alokasi', 'Lihat daftar pemasukan', 'budget m-alokasi');
    var al = BP.alokasiUntuk(t.id), persen = al ? al.persen : bawaanPersen();
    var html = '<form class="tumpuk-16 sempit" data-form="alokasi-ubah" novalidate><input type="hidden" name="trx" value="' + esc(t.id) + '">' +
      '<div class="kartu baris-antara"><span class="redup">Pendapatan</span><strong class="angka">' + rp(t.nominal) + '</strong></div>' +
      PAR.alokasi.pos.map(function (p) {
        var v = Math.round(persen[p.kunci] * 100);
        return '<div class="kartu baris"><span class="titik-warna w-' + p.warna + '" style="margin-top:0"></span>' +
          '<div class="isi-penuh tumpuk-4"><label for="p-' + p.kunci + '" class="tebal">' + p.label + '</label><span class="kecil redup angka" id="n-' + p.kunci + '">' + rp(H.bagianPersen(t.nominal, v / 100)) + '</span></div>' +
          '<span class="isian-akhiran" style="width:96px"><input class="isian angka" id="p-' + p.kunci + '" name="' + p.kunci + '" inputmode="numeric" maxlength="3" autocomplete="off" value="' + v + '" data-ubah="persen-alokasi" style="padding-right:36px;text-align:right"><b>%</b></span></div>';
      }).join('') +
      '<div class="kartu baris-antara" id="totalPersen" aria-live="polite"></div>' +
      ui.kotakInfo('Kebutuhan sudah termasuk cicilan. Pedoman OJK: biaya hidup sekitar 40% dan cicilan maksimal 30% dari pendapatan.') +
      '<p class="galat" role="alert"></p>' +
      '<button class="tombol tombol-primer tombol-penuh" type="submit">Simpan dan setujui</button>' +
      '<button class="tombol tombol-garis tombol-penuh" type="button" data-aksi="alokasi-bawaan">Kembalikan ke ' + PAR.alokasi.pos.map(function (p) { return Math.round(p.persen * 100); }).join('/') + '</button></form>';
    return {
      judul: 'Ubah persentase', kembali: '#/alokasi/usulan?trx=' + encodeURIComponent(t.id), nav: 'budget m-alokasi', html: html,
      setelah: function (main) { hitungPersen(main.querySelector('form')); }
    };
  };

  function hitungPersen(f) {
    if (!f) return 0;
    var t = BP.cariTrx(f.elements.trx.value), total = 0, persen = {};
    PAR.alokasi.pos.forEach(function (p) {
      var v = Number(f.elements[p.kunci].value) || 0;
      total += v;
      persen[p.kunci] = v / 100;
    });
    // Saat totalnya 100%, sisa pembulatan masuk ke Kebutuhan seperti pada pembagian yang disimpan.
    if (t) {
      H.alokasi(t.nominal, persen).forEach(function (p) {
        var n = document.getElementById('n-' + p.kunci);
        if (n) n.textContent = rp(p.nominal);
      });
    }
    var el = document.getElementById('totalPersen');
    if (el) {
      el.innerHTML = '<span class="tebal">Total</span><strong class="angka ' + (total === 100 ? 'primer' : 'merah') + '">' + total + '%' + (total === 100 ? '' : total < 100 ? ' (kurang ' + (100 - total) + '%)' : ' (lebih ' + (total - 100) + '%)') + '</strong>';
    }
    return total;
  }

  BP.saatKetik['persen-alokasi'] = function (el) {
    var v = BP.bersihAngka(el, 3);
    if (v != null && v > 100) el.value = '100';
    hitungPersen(el.form);
  };

  aksi['alokasi-bawaan'] = function () {
    var f = document.querySelector('form[data-form="alokasi-ubah"]');
    if (!f) return;
    PAR.alokasi.pos.forEach(function (p) { f.elements[p.kunci].value = Math.round(p.persen * 100); });
    hitungPersen(f);
  };

  form['alokasi-ubah'] = function (f) {
    galat(f, '');
    var total = hitungPersen(f);
    if (total !== 100) return galat(f, 'Total persentase harus 100%. Sekarang ' + total + '%.', f.elements.kebutuhan);
    var id = f.elements.trx.value, t = BP.cariTrx(id);
    if (!t) { BP.toast('Pemasukan tidak ditemukan.'); BP.ganti('#/budget?tab=alokasi'); return; }
    var persen = {};
    PAR.alokasi.pos.forEach(function (p) { persen[p.kunci] = (Number(f.elements[p.kunci].value) || 0) / 100; });
    var al = BP.alokasiUntuk(id);
    if (al) { al.persen = persen; al.pendapatan = t.nominal; al.disetujui = BP.hariIni(); }
    else d().alokasi.push({ id: BP.uid(), trxId: id, pendapatan: t.nominal, persen: persen, disetujui: BP.hariIni() });
    BP.simpan();
    BP.toast('Pembagian disimpan dan disetujui', 'centang');
    BP.kembali('#/alokasi/usulan?trx=' + encodeURIComponent(id));
  };

  /* ----- C-03 s.d. C-04 · Dana darurat ----- */

  function tabDanaDarurat() {
    var s = BP.statusDanaDarurat(), tg = s.target, dt = d();
    var kiri = '', kanan = '';
    var kurang = Math.max(0, tg.awal - s.terkumpul);
    kiri += '<div class="kartu tumpuk">' +
      '<div class="baris-antara"><span class="label redup">Terkumpul</span>' + ui.pil(tg.label, 'netral') + '</div>' +
      ui.besar(rp(s.terkumpul));
    if (s.basis > 0) {
      kiri += ui.progres(s.progresAwal, '', 'Progres menuju target awal') +
        '<div class="baris-antara kecil"><span>' + H.formatPersenBatas(Math.min(s.progresAwal, 9.99)) + ' dari target awal (' + tg.kelipatanAwal + '×)</span><span class="angka">' + rp(tg.awal) + '</span></div>' +
        (tg.penuh ? '<div class="baris-antara kecil"><span class="redup">Target penuh (' + tg.kelipatanPenuh + '×)</span><span class="angka">' + rp(tg.penuh) + '</span></div>' : '<p class="kecil redup">Pekerja lepas: minimal 6× pengeluaran bulanan, lebih banyak lebih aman.</p>') +
        '<p class="kecil">' + (kurang > 0 ? 'Kurang <strong>' + rp(kurang) + '</strong> lagi untuk target awal.' : tg.penuh && s.terkumpul < tg.penuh ? 'Target awal tercapai. Lanjutkan ke target penuh.' : 'Target tercapai. Pertahankan dan isi kembali bila terpakai.') + '</p>';
    } else {
      kiri += ui.kotakInfo('Target belum bisa dihitung karena belum ada data pengeluaran. Catat pengeluaranmu, atau isi perkiraan pengeluaran bulanan di bawah.');
    }
    var w = s.dompet, lama = H.totalDanaDarurat(dt.danaDarurat.setoran);
    // Catatan lama yang uangnya sudah masuk saldo sebuah dompet.
    var terserap = dt.danaDarurat.setoran.filter(function (x) { return x.dompetId; });
    if (w) {
      kiri += '<a class="baris-dompet dalam' + (w.bukuKas ? '' : ' luar') + '" href="#/dompet/detail?id=' + encodeURIComponent(w.id) + '">' + ui.ikonDompet(w) +
          '<span class="teks"><span class="nama">Disimpan di ' + esc(w.nama) + '</span><span class="ket">Saldo dompet ini menjadi dana darurat terkumpul</span></span>' + ikon('kanan', 18) + '</a>' +
        '<div class="aksi-dua"><a class="tombol tombol-primer" href="#/pindah?ke=' + encodeURIComponent(w.id) + '">' + ikon('tambah', 18) + 'Setor</a>' +
        '<a class="tombol tombol-garis" href="#/pindah?dari=' + encodeURIComponent(w.id) + '">' + ikon('kurang', 18) + 'Tarik</a></div>' +
        '<button type="button" class="tautan kecil" data-aksi="dd-lepas" style="align-self:center">Lepas tautan dompet</button></div>';
    } else {
      kiri += '<div class="aksi-dua"><a class="tombol tombol-primer" href="#/dana-darurat/setoran?jenis=setor">' + ikon('tambah', 18) + 'Setor</a>' +
        '<a class="tombol tombol-garis" href="#/dana-darurat/setoran?jenis=tarik">' + ikon('kurang', 18) + 'Tarik</a></div></div>';
      // Belum ditautkan: tawarkan dompet di luar buku kas yang belum dipakai pensiun atau tujuan lain.
      var calon = BP.dompetAktif().filter(function (x) { return !x.bukuKas && x.id !== dt.pensiun.dompetId && !BP.tujuanDompet(x.id); });
      kiri += '<form class="kartu tumpuk-8" data-form="dd-tautkan" novalidate><h2>Simpan di dompet</h2>' +
        '<p class="kecil redup">Tautkan dana darurat ke dompetnya, misalnya tabungan syariah yang terpisah dari rekening harian. Saldo dompet itu langsung jadi jumlah terkumpul, dan setor atau tarik dicatat sebagai pindah.</p>' +
        (calon.length
          ? ui.pilihDompet({ nama: 'dompet', label: 'Dompet penyimpanan', labelDiAtas: true, judul: 'Simpan di dompet mana?', daftar: calon }) + '<p class="galat" role="alert"></p>' +
            '<div class="aksi-dua"><button class="tombol tombol-lembut" type="submit">Tautkan</button><a class="tombol tombol-garis" href="#/dompet/tambah?pakai=dana-darurat">Buat dompet baru</a></div>'
          : '<a class="tombol tombol-lembut tombol-penuh" href="#/dompet/tambah?pakai=dana-darurat">' + ikon('tambah', 18) + 'Buat dompet dana darurat</a>') +
        (lama > 0 ? '<p class="kecil redup">Dompet baru memakai catatan setoran di sini (' + rp(lama) + ') sebagai saldo awalnya.</p>' : '') +
        '</form>';
    }

    // Sama dengan kartu Dana darurat di halaman Tujuan: jatah pos ini dari rata-rata pemasukan sebulan.
    var rdd = BP.rencanaDanaDarurat();
    if (s.basis > 0 && rdd.jatah > 0) {
      kiri += ui.kotakInfo('Usulan alokasi menyisihkan ' + H.formatPersen(rdd.persen) + ' dari rata-rata pemasukanmu, yaitu sekitar ' + rp(rdd.jatah) + ' per bulan.' +
        (kurang > 0 && rdd.rencana.n ? ' Dengan setoran ini, target awal tercapai sekitar ' + H.namaBulan(rdd.rencana.bulanSelesai) + '.' : ''), '', 'budget');
    }

    var dasar = s.manual ? 'Angka yang kamu isi sendiri.'
      : s.rata.perkiraan ? (s.rata.nilai > 0 ? 'Perkiraan dari pengeluaran ' + H.namaBulan(s.rata.bulan[0]) + ', karena belum ada bulan yang tercatat penuh.' : 'Belum ada pengeluaran tercatat.')
      : 'Rata-rata ' + s.rata.bulan.length + ' bulan terakhir (' + s.rata.bulan.map(function (b) { return H.namaBulanSaja(b); }).join(', ') + ').';
    kanan += '<form class="kartu tumpuk" data-form="dd-basis" novalidate><div class="tumpuk-4"><h2>Dasar hitung target</h2>' +
      '<p class="kecil redup">Pengeluaran bulanan <strong class="angka">' + rp(s.basis) + '</strong>. ' + dasar + '</p>' +
      '<p class="kecil redup">Status: ' + esc(tg.label) + ', target ' + esc(tg.teks) + ' (anjuran OJK). <a href="#/profil">Ubah status</a>.</p></div>' +
      ui.isianUang({ label: 'Pakai angka sendiri (opsional)', nama: 'basis', nilai: s.manual || 0, placeholder: H.formatAngka(s.rata.nilai || 0) }) +
      '<p class="galat" role="alert"></p>' +
      (s.manual ? '<div class="aksi-dua"><button class="tombol tombol-lembut" type="submit">Pakai angka ini</button><button class="tombol tombol-garis" type="button" data-aksi="dd-otomatis">Pakai rata-rata</button></div>'
        : '<button class="tombol tombol-lembut tombol-penuh" type="submit">Pakai angka ini</button>') + '</form>';

    if (w) {
      var akt = BP.aktivitas({ dompetId: w.id }).slice(0, 8);
      kanan += '<section class="tumpuk-8"><div class="judul-bagian"><h2>Riwayat ' + esc(w.nama) + '</h2><a class="tautan kecil" href="#/riwayat?dompet=' + encodeURIComponent(w.id) + '">Lihat semua</a></div>' +
        (akt.length ? '<div class="kartu-daftar">' + akt.map(function (x) { return ui.barisAktivitas(x, { dompetId: w.id }); }).join('') + '</div>'
          : '<div class="kartu">' + ui.kosong('perisai', 'Belum ada setoran', 'Pakai tombol Setor setiap kali kamu memindahkan uang ke dompet ini.') + '</div>') + '</section>';
      if (dt.danaDarurat.setoran.length) kanan += '<p class="kecil redup">' + dt.danaDarurat.setoran.length + ' catatan setoran sebelum memakai dompet tetap tersimpan, tetapi tidak dihitung lagi.</p>';
    }
    var riwayat = w ? [] : dt.danaDarurat.setoran.filter(function (x) { return !x.dompetId; }).sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : 0; });
    if (!w) kanan += '<section class="tumpuk-8"><div class="judul-bagian"><h2>Riwayat setoran</h2></div>' + (riwayat.length ? '<div class="kartu-daftar">' + riwayat.map(function (x) {
      var tarik = x.jenis === 'tarik';
      return '<div class="baris-teman"><span class="ikon-bulat ' + (tarik ? 'merah' : '') + '">' + ikon(tarik ? 'kurang' : 'tambah', 18) + '</span>' +
        '<div class="teks"><strong>' + (tarik ? 'Tarik' : 'Setor') + (x.catatan ? ' · ' + esc(x.catatan) : '') + '</strong><span class="ket">' + H.formatTanggal(x.tanggal, 'sedang') + '</span></div>' +
        '<strong class="angka nominal ' + (tarik ? 'keluar' : 'masuk') + '">' + (tarik ? '−' : '+') + rp(x.nominal) + '</strong>' +
        '<button type="button" class="tombol-ikon" data-aksi="hapus-dd" data-id="' + esc(x.id) + '" aria-label="Hapus catatan ' + (tarik ? 'penarikan' : 'setoran') + ' ' + rp(x.nominal) + '">' + ikon('sampah', 18) + '</button></div>';
    }).join('') + '</div>' : '<div class="kartu">' + ui.kosong('perisai', 'Belum ada setoran', 'Catat setiap setoran supaya progresnya terlihat.') + '</div>') +
      (terserap.length ? '<p class="kecil redup">' + terserap.length + ' catatan setoran lama sudah menjadi saldo ' + esc(BP.namaDompet(terserap[0].dompetId)) + ', jadi tidak dihitung lagi di sini.</p>' : '') + '</section>';
    kanan += '<p class="kecil redup">' + esc(PAR.danaDarurat.sumber) + ' Simpan dana darurat terpisah dari rekening harian, misalnya di tabungan syariah.</p>';

    return '<div class="dua-kolom"><div class="tumpuk-16">' + kiri + '</div><div class="tumpuk-16">' + kanan + '</div></div>';
  }

  form['dd-tautkan'] = function (f) {
    galat(f, '');
    var id = f.elements.dompet ? f.elements.dompet.value : '';
    if (!BP.dompetBisaDipakai(id)) return galat(f, 'Pilih dompet terlebih dahulu.', f.elements.dompet);
    d().danaDarurat.dompetId = id;
    BP.simpan();
    BP.toast('Dana darurat sekarang memakai saldo ' + BP.namaDompet(id), 'centang');
    BP.renderUlang();
  };

  aksi['dd-lepas'] = function () {
    var dd = d().danaDarurat, sisa = Math.max(0, H.totalDanaDarurat(dd.setoran));
    BP.tanya({
      judul: 'Lepas tautan dompet?',
      isi: 'Dana darurat kembali memakai catatan setor dan tarik di halaman ini, yang sekarang berjumlah ' + rp(sisa) + '. Saldo dan riwayat ' + esc(BP.namaDompet(dd.dompetId)) + ' tidak berubah.',
      ya: 'Lepas tautan'
    }).then(function (ok) {
      if (!ok) return;
      d().danaDarurat.dompetId = null;
      BP.simpan();
      BP.toast('Tautan dompet dilepas');
      BP.renderUlang();
    });
  };

  form['dd-basis'] = function (f) {
    galat(f, '');
    var v = BP.nilaiUang(f.elements.basis);
    d().danaDarurat.pengeluaranManual = v > 0 ? v : null;
    BP.simpan();
    BP.toast(v > 0 ? 'Target dihitung dari ' + rp(v) + ' per bulan' : 'Target kembali memakai rata-rata pengeluaran');
    BP.renderUlang();
  };

  aksi['dd-otomatis'] = function () {
    d().danaDarurat.pengeluaranManual = null;
    BP.simpan();
    BP.toast('Target kembali memakai rata-rata pengeluaran');
    BP.renderUlang();
  };

  aksi['hapus-dd'] = function (el) {
    var id = el.getAttribute('data-id');
    var x = d().danaDarurat.setoran.filter(function (s) { return s.id === id; })[0];
    if (!x) return;
    if (H.totalDanaDarurat(d().danaDarurat.setoran.filter(function (s) { return s.id !== id; })) < 0) {
      BP.toast('Setoran ini sudah dipakai untuk penarikan. Hapus catatan penarikannya dulu.');
      return;
    }
    BP.tanya({ judul: 'Hapus catatan ini?', isi: (x.jenis === 'tarik' ? 'Penarikan ' : 'Setoran ') + rp(x.nominal) + ', ' + H.formatTanggal(x.tanggal, 'sedang') + '.', ya: 'Hapus', bahaya: true }).then(function (ok) {
      if (!ok) return;
      d().danaDarurat.setoran = d().danaDarurat.setoran.filter(function (s) { return s.id !== id; });
      BP.simpan();
      BP.toast('Catatan dihapus');
      BP.renderUlang();
    });
  };

  var drafDD = null; // tanggal dan catatan yang dibawa saat berganti Setor/Tarik
  hal['dana-darurat/setoran'] = function (q) {
    var jenis = q.jenis === 'tarik' ? 'tarik' : 'setor';
    var s = BP.statusDanaDarurat();
    // Sudah memakai dompet: setor dan tarik dicatat sebagai pindah ke atau dari dompet itu.
    if (s.dompet) {
      var n = H.parseAngka(q.nominal);
      return { alihkan: '#/pindah?' + (jenis === 'tarik' ? 'dari=' : 'ke=') + encodeURIComponent(s.dompet.id) + (n ? '&nominal=' + n : '') };
    }
    var bawa = drafDD || {};
    drafDD = null;
    var html = '<form class="tumpuk-16 sempit" data-form="dd-setoran" novalidate>' +
      '<div class="segmen" role="radiogroup" aria-label="Jenis catatan">' + ui.radioSegmen('jenis', [['setor', 'Setor'], ['tarik', 'Tarik']], jenis, 'jenis-dd') + '</div>' +
      '<div class="kartu baris-antara"><span class="redup">Terkumpul saat ini</span><strong class="angka">' + rp(s.terkumpul) + '</strong></div>' +
      ui.isianUang({ label: jenis === 'tarik' ? 'Nominal yang ditarik' : 'Nominal setoran', nama: 'nominal', nilai: H.parseAngka(q.nominal), wajib: true }) +
      ui.isianTanggal({ label: 'Tanggal', nama: 'tanggal', nilai: H.validISO(bawa.tanggal) ? bawa.tanggal : BP.hariIni() }) +
      '<label class="kolom"><span>Catatan (opsional)</span><input class="isian" name="catatan" maxlength="120" placeholder="' + (jenis === 'tarik' ? 'Contoh: biaya rumah sakit' : 'Contoh: setoran bulanan') + '" value="' + esc(bawa.catatan || '') + '"></label>' +
      (jenis === 'tarik' ? ui.kotakInfo('Pakai dana darurat hanya untuk keadaan mendesak dan tidak terduga. Isi kembali secepatnya setelah dipakai.', 'peringatan')
        : ui.kotakInfo('Budget+ hanya mencatat. Pindahkan uangnya sendiri ke rekening dana daruratmu, misalnya tabungan syariah.')) +
      '<p class="galat" role="alert"></p>' +
      '<button class="tombol tombol-primer tombol-penuh" type="submit">' + (jenis === 'tarik' ? 'Simpan penarikan' : 'Simpan setoran') + '</button></form>';
    return { judul: jenis === 'tarik' ? 'Tarik dana darurat' : 'Setor dana darurat', kembali: '#/budget?tab=dana-darurat', nav: 'budget m-darurat', html: html };
  };

  BP.saatGanti['jenis-dd'] = function (el) {
    var e = el.form.elements, n = BP.nilaiUang(e.nominal);
    drafDD = { tanggal: e.tanggal.value, catatan: e.catatan.value };
    BP.ganti('#/dana-darurat/setoran?jenis=' + el.value + (n ? '&nominal=' + n : ''));
  };

  form['dd-setoran'] = function (f) {
    galat(f, '');
    var jenis = BP.nilaiRadio(f, 'jenis') === 'tarik' ? 'tarik' : 'setor';
    var nominal = BP.nilaiUang(f.elements.nominal), tanggal = f.elements.tanggal.value;
    if (nominal <= 0) return galat(f, 'Masukkan nominal lebih dari Rp0.', f.elements.nominal);
    if (!H.validISO(tanggal)) return galat(f, 'Pilih tanggal yang valid.', f.elements.tanggal);
    var terkumpul = H.totalDanaDarurat(d().danaDarurat.setoran);
    if (jenis === 'tarik' && nominal > terkumpul) return galat(f, 'Penarikan melebihi dana darurat yang tercatat (' + rp(terkumpul) + ').', f.elements.nominal);
    d().danaDarurat.setoran.push({ id: BP.uid(), jenis: jenis, nominal: nominal, tanggal: tanggal, catatan: f.elements.catatan.value.trim().slice(0, 120) });
    BP.simpan();
    BP.toast((jenis === 'tarik' ? 'Penarikan ' : 'Setoran ') + rp(nominal) + ' tercatat', 'centang');
    BP.kembali('#/budget?tab=dana-darurat');
  };

  /* ================= D · Zakat ================= */

  var TAB_ZAKAT = [['penghasilan', 'Penghasilan'], ['simpanan', 'Simpanan'], ['fitrah', 'Fitrah'], ['riwayat', 'Riwayat']];

  hal.zakat = function (q) {
    var tab = TAB_ZAKAT.filter(function (t) { return t[0] === q.tab; })[0] || TAB_ZAKAT[0];
    var isi = tab[0] === 'simpanan' ? tabSimpanan() : tab[0] === 'fitrah' ? tabFitrah() : tab[0] === 'riwayat' ? tabRiwayatZakat() : tabPenghasilan(q);
    var html = '<div class="tumpuk-16"><nav class="segmen" aria-label="Jenis zakat">' + TAB_ZAKAT.map(function (t) {
      return '<a href="#/zakat?tab=' + t[0] + '"' + (t[0] === tab[0] ? ' aria-current="page"' : '') + '>' + t[1] + '</a>';
    }).join('') + '</nav>' + isi + '</div>';
    return { judul: 'Zakat', judulAtas: true, nav: 'zakat m-zakat', html: html };
  };

  // Pembayaran yang sudah dicatat untuk satu tagihan zakat.
  function kotakBayar(daftar) {
    if (!daftar.length) return '';
    var satu = daftar.length === 1, total = daftar.reduce(function (a, r) { return a + r.nominal; }, 0);
    return '<div class="kotak-info">' + ikon('centang', 20) + '<div class="tumpuk-4"><strong>Sudah dibayar ' + (satu ? H.formatTanggal(daftar[0].tanggal, 'sedang') : rp(total) + ' dalam ' + daftar.length + ' kali') + '</strong>' +
      daftar.map(function (r) {
        return '<span class="kecil redup">' + (satu ? '' : H.formatTanggal(r.tanggal, 'sedang') + ': ') + rp(r.nominal) + ' melalui ' + esc(r.kanal) + (r.catatan ? ' · ' + esc(r.catatan) : '') + '</span>';
      }).join('') + '</div></div>';
  }
  // s: hasil BP.zakatBulan, BP.zakatHaul, atau zakatFitrah. Riwayat bayar, sisa yang belum dibayar, dan tombol untuk mencatatnya.
  function bagianBayar(s, href, kelasTombol) {
    var html = kotakBayar(s.daftar);
    if (s.dariTahunan > 0) html += ui.kotakInfo((s.lunas && !s.daftar.length ? 'Sudah tertutup' : rp(s.dariTahunan) + ' tertutup') + ' pembayaran zakat setahun.', '', 'centang');
    if (s.lunas) return html;
    var ada = s.kurang < s.tagihan;
    return html + (ada ? '<div class="baris-antara"><span class="redup">Masih kurang</span><strong class="angka emas">' + rp(s.kurang) + '</strong></div>' : '') +
      '<a class="tombol ' + (kelasTombol || 'tombol-emas') + ' tombol-penuh" href="' + href + '">' + ikon('centang', 20) + (ada ? 'Tandai kekurangan sudah dibayar' : 'Tandai sudah dibayar') + '</a>';
  }

  function tabPenghasilan(q) {
    var bulan = ui.bulanDariQuery(q);
    var z = BP.zakatBulan(bulan);
    var html = ui.pilihBulan('zakat', bulan, 'tab=penghasilan') + '<div class="dua-kolom"><div class="tumpuk-16">';
    html += '<div class="kartu tumpuk">' +
      '<div class="baris-antara"><span class="label redup">Penghasilan ' + H.namaBulan(bulan) + '</span>' + (z.wajib ? ui.pil('Mencapai nisab', 'emas') : ui.pil('Di bawah nisab', 'netral')) + '</div>' +
      ui.besar(rp(z.penghasilan)) +
      ui.progres(z.nisab ? z.penghasilan / z.nisab : 0, 'emas', 'Penghasilan dibanding nisab bulanan') +
      '<div class="baris-antara kecil"><span class="redup">Nisab per bulan</span><span class="angka">' + rp(z.nisab) + '</span></div></div>';
    if (z.wajib) {
      html += '<div class="kartu tumpuk"><span class="label redup">Zakat penghasilan · ' + BP.teksTarifZakat() + '</span>' + ui.besar(rp(z.zakat), 'emas') +
        '<span class="kecil redup">' + rp(z.penghasilan) + ' × ' + BP.teksTarifZakat() + '</span>' + bagianBayar(z, '#/zakat/tandai?jenis=penghasilan&periode=' + bulan) + '</div>';
    } else {
      html += kotakBayar(z.daftar);
      html += ui.kotakInfo(z.penghasilan > 0
        ? 'Penghasilan bulan ini belum mencapai nisab, jadi belum wajib zakat penghasilan bulanan. Kamu tetap bisa berinfak atau bersedekah. Bila penghasilanmu tidak tetap, lihat hitungan tahunan.'
        : 'Belum ada pemasukan tercatat di bulan ini. <a href="#/catat?jenis=masuk">Catat pemasukan</a>.', 'emas', 'zakat');
    }
    html += '</div><div class="tumpuk-16">';
    var tahun = bulan.slice(0, 4), zt = BP.zakatTahun(tahun);
    html += '<div class="kartu tumpuk-8"><h2>Hitungan tahunan ' + tahun + '</h2><p class="kecil redup">Untuk penghasilan tidak tetap: zakat dihitung dari total Januari–Desember bila mencapai nisab tahunan. Pembayaran bulanan yang sudah dicatat mengurangi kekurangannya.</p>' +
      rincian([['Total penghasilan', rp(zt.total)], ['Nisab per tahun', rp(zt.nisab)], ['Zakat setahun (' + BP.teksTarifZakat() + ')', zt.wajib ? rp(zt.zakatSetahun) : 'Belum wajib'], ['Sudah dibayar', rp(zt.bayar)], ['Kekurangan', zt.kurang > 0 ? '<strong class="emas">' + rp(zt.kurang) + '</strong>' : rp(0)]]) +
      kotakBayar(zt.daftar.filter(function (r) { return r.jenis === 'penghasilan-tahunan'; })) +
      (zt.wajib && zt.kurang > 0 ? '<a class="tombol tombol-garis tombol-penuh" href="#/zakat/tandai?jenis=penghasilan-tahunan&periode=' + tahun + '">Tandai ' + (zt.bayar > 0 ? 'kekurangan' : 'zakat setahun') + ' sudah dibayar</a>' : '') + '</div>';
    html += ui.rinci('Dasar hitungan dan sumber nisab', esc(PAR.zakat.dasarPenghasilan) + ' Nisab: ' + esc(PAR.zakat.sumberNisab) + ' ' + esc(PAR.zakat.pembanding24Karat.keterangan));
    html += ui.disclaimer() + '</div></div>';
    return html;
  }

  function tabSimpanan() {
    var dt = d(), kini = BP.hariIni();
    var hs = H.statusHaul(dt.zakat.simpanan, kini);
    var html = '<div class="dua-kolom"><div class="tumpuk-16">';
    if (hs.adaCatatan) {
      html += '<div class="kartu tumpuk"><div class="baris-antara"><span class="label redup">Saldo simpanan terakhir</span>' + (hs.mencapaiNisab ? ui.pil('Mencapai nisab', 'emas') : ui.pil('Di bawah nisab', 'netral')) + '</div>' +
        ui.besar(rp(hs.saldoTerakhir)) + ui.progres(hs.saldoTerakhir / hs.nisab, 'emas', 'Saldo dibanding nisab') +
        '<div class="baris-antara kecil"><span class="redup">Nisab (85 gram emas)</span><span class="angka">' + rp(hs.nisab) + '</span></div></div>';
    }
    if (hs.berjalan) {
      var b = hs.berjalan;
      html += '<div class="kartu tumpuk"><div class="baris-antara"><h2>Haul berjalan</h2>' + ui.pil(b.sisaHari + ' hari lagi', 'emas') + '</div>' +
        ui.progres(b.lamaHari ? b.sudahHari / b.lamaHari : 0, 'emas', 'Progres haul') +
        rincian([['Mulai', H.formatTanggal(b.mulai, 'sedang') + '<br><span class="kecil redup">' + H.formatHijriah(b.mulai) + '</span>'], ['Berakhir', H.formatTanggal(b.akhir, 'sedang') + '<br><span class="kecil redup">' + H.formatHijriah(b.akhir) + '</span>'], ['Perkiraan zakat', '<strong class="emas">' + rp(hs.perkiraanZakat) + '</strong>']]) +
        '<p class="kecil redup">Perkiraan = ' + BP.teksTarifZakat() + ' × saldo terakhir. Angka pasti dihitung dari saldo saat haul berakhir.</p></div>';
    } else if (hs.adaCatatan && !hs.mencapaiNisab) {
      html += ui.kotakInfo('Saldo di bawah nisab, jadi haul belum berjalan. Haul dimulai saat saldo tercatat mencapai nisab.', 'emas', 'jam');
    }
    hs.selesai.slice().reverse().forEach(function (x) {
      var s = BP.zakatHaul(x);
      html += '<div class="kartu tumpuk-8"><div class="baris-antara"><strong>Haul selesai ' + H.formatTanggal(x.akhir, 'sedang') + '</strong>' + (s.lunas ? ui.pil('Sudah dibayar') : ui.pil(s.sebagian ? 'Dibayar sebagian' : 'Jatuh tempo', 'emas')) + '</div>' +
        '<span class="kecil redup">' + H.formatHijriah(x.mulai) + ' sampai ' + H.formatHijriah(x.akhir) + ' · ' + BP.teksTarifZakat() + ' × ' + rp(x.saldoAkhir) + '</span>' +
        '<strong class="angka emas" style="font-size:20px">' + rp(x.zakat) + '</strong>' + bagianBayar(s, '#/zakat/tandai?jenis=simpanan&periode=' + x.akhir) + '</div>';
    });
    if (!hs.adaCatatan) {
      html += '<div class="kartu">' + ui.kosong('celengan', 'Belum ada catatan saldo', 'Catat total simpananmu (tabungan, deposito, emas) untuk menghitung haul dan zakat simpanan.') + '</div>';
    }
    html += '</div><div class="tumpuk-16">';
    html += '<form class="kartu tumpuk" data-form="saldo-simpanan" novalidate><h2>Catat saldo simpanan</h2>' +
      '<p class="kecil redup">Catat lagi bila saldo berubah banyak, terutama bila turun di bawah nisab.</p>' +
      ui.isianUang({ label: 'Total simpanan', nama: 'saldo', placeholder: 'Contoh: 25.000.000', wajib: true }) +
      (BP.dompetAda().length ? '<button type="button" class="tautan kecil" data-aksi="isi-saldo-dompet" style="align-self:flex-start">Isi dari total semua dompet (' + rp(Math.max(0, BP.ringkasDompet().total)) + ')</button>' : '') +
      ui.isianTanggal({ label: 'Per tanggal', nama: 'tanggal', nilai: kini, maks: kini, judul: 'Saldo per tanggal' }) +
      '<label class="kolom"><span>Catatan (opsional)</span><input class="isian" name="catatan" maxlength="120" placeholder="Contoh: tabungan + emas"></label>' +
      '<p class="galat" role="alert"></p><button class="tombol tombol-primer tombol-penuh" type="submit">Simpan saldo</button></form>';
    var catatan = dt.zakat.simpanan.slice().sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : 0; });
    if (catatan.length) {
      html += '<section class="tumpuk-8"><div class="judul-bagian"><h2>Catatan saldo</h2></div><div class="kartu-daftar">' + catatan.map(function (c) {
        return '<div class="baris-teman"><span class="ikon-bulat emas">' + ikon('celengan', 18) + '</span><div class="teks"><strong class="angka">' + rp(c.saldo) + '</strong><span class="ket">' + H.formatTanggal(c.tanggal, 'sedang') + (c.catatan ? ' · ' + esc(c.catatan) : '') + '</span></div>' +
          '<button type="button" class="tombol-ikon" data-aksi="hapus-saldo" data-id="' + esc(c.id) + '" aria-label="Hapus catatan saldo ' + rp(c.saldo) + '">' + ikon('sampah', 18) + '</button></div>';
      }).join('') + '</div></section>';
    }
    html += ui.rinci('Cara haul dihitung', 'Haul dihitung dengan kalender Hijriah Umm al-Qura (354 atau 355 hari). Haul dimulai saat saldo mencapai nisab dan dimulai ulang bila saldo tercatat turun di bawah nisab.', 'jam') + ui.disclaimer() + '</div></div>';
    return html;
  }

  form['saldo-simpanan'] = function (f) {
    galat(f, '');
    var teks = f.elements.saldo.value.trim(), tanggal = f.elements.tanggal.value, kini = BP.hariIni();
    if (teks === '') return galat(f, 'Isi total simpanan (boleh 0).', f.elements.saldo);
    if (!H.validISO(tanggal)) return galat(f, 'Pilih tanggal yang valid.', f.elements.tanggal);
    if (tanggal > kini) return galat(f, 'Tanggal tidak boleh setelah hari ini.', f.elements.tanggal);
    var saldo = BP.nilaiUang(f.elements.saldo);
    d().zakat.simpanan.push({ id: BP.uid(), tanggal: tanggal, saldo: saldo, catatan: f.elements.catatan.value.trim().slice(0, 120) });
    BP.simpan();
    BP.toast('Saldo ' + rp(saldo) + ' tercatat', 'centang');
    BP.renderUlang();
  };

  // Zakat maal membaca semua dompet, termasuk yang di luar buku kas dan yang diarsipkan.
  aksi['isi-saldo-dompet'] = function () {
    var f = document.querySelector('form[data-form="saldo-simpanan"]');
    if (!f) return;
    f.elements.saldo.value = H.formatAngka(Math.max(0, BP.ringkasDompet().total));
    if (!f.elements.catatan.value.trim()) f.elements.catatan.value = 'Total semua dompet';
    try { f.elements.saldo.focus(); } catch (e) { /* abaikan */ }
  };

  aksi['hapus-saldo'] = function (el) {
    var id = el.getAttribute('data-id');
    var c = d().zakat.simpanan.filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    BP.tanya({ judul: 'Hapus catatan saldo?', isi: rp(c.saldo) + ' per ' + H.formatTanggal(c.tanggal, 'sedang') + '. Status haul akan dihitung ulang.', ya: 'Hapus', bahaya: true }).then(function (ok) {
      if (!ok) return;
      d().zakat.simpanan = d().zakat.simpanan.filter(function (x) { return x.id !== id; });
      BP.simpan();
      BP.toast('Catatan saldo dihapus');
      BP.renderUlang();
    });
  };

  // Zakat fitrah satu tahun Hijriah menurut jumlah jiwa dan besaran per jiwa sekarang.
  function zakatFitrah(tahunHijriah) {
    var dt = d(), zf = H.zakatFitrah(dt.profil.anggotaKeluarga, dt.zakat.fitrahPerJiwa || PAR.zakat.fitrahPerJiwa);
    var daftar = BP.zakatFitrahDibayar(tahunHijriah), bayar = daftar.reduce(function (a, r) { return a + r.nominal; }, 0);
    return { jiwa: zf.jiwa, perJiwa: zf.perJiwa, tagihan: zf.total, daftar: daftar, bayar: bayar, kurang: Math.max(0, zf.total - bayar), lunas: bayar > 0 && bayar >= zf.total, sebagian: bayar > 0 && bayar < zf.total };
  }

  function tabFitrah() {
    var dt = d(), kini = BP.hariIni();
    var jf = H.jadwalFitrah(kini);
    var perJiwa = dt.zakat.fitrahPerJiwa || PAR.zakat.fitrahPerJiwa;
    var zf = zakatFitrah(jf.tahunHijriah);
    var html = '<div class="dua-kolom"><div class="tumpuk-16">';
    html += '<form class="kartu tumpuk" data-form="fitrah" novalidate><div class="baris-antara"><span class="label redup">Zakat fitrah ' + jf.tahunHijriah + ' H</span>' + (zf.lunas ? ui.pil('Sudah dibayar') : zf.sebagian ? ui.pil('Dibayar sebagian', 'emas') : jf.dalamMasaPengingat ? ui.pil('Waktunya menunaikan', 'emas') : ui.pil('Belum waktunya', 'netral')) + '</div>' +
      '<strong class="besar angka emas" id="totalFitrah">' + rp(zf.tagihan) + '</strong>' +
      '<span class="kecil redup" id="rumusFitrah">' + zf.jiwa + ' jiwa × ' + rp(zf.perJiwa) + '</span>' +
      '<div class="kolom"><span class="label-kolom" id="labelJiwa">Jumlah jiwa yang ditanggung</span>' + ui.stepper('jiwa', zf.jiwa, 1, 50, 'jiwa', 'labelJiwa') + '</div>' +
      ui.isianUang({ label: 'Besaran per jiwa', nama: 'perJiwa', nilai: perJiwa, ketik: 'fitrah', bantuan: esc(PAR.zakat.sumberFitrah) + ' Sesuaikan bila lembaga di daerahmu menetapkan angka lain.' }) +
      '<div class="tumpuk" id="bayarFitrah" data-tahun="' + jf.tahunHijriah + '">' + bayarFitrah(zf, jf.tahunHijriah) + '</div></form>';
    html += '</div><div class="tumpuk-16">';
    html += '<div class="kartu tumpuk-8"><h2>Jadwal ' + jf.tahunHijriah + ' H</h2>' +
      rincian([
        ['Awal Ramadan', H.formatTanggal(jf.awalRamadan, 'panjang')],
        ['Pengingat Budget+', H.formatTanggal(jf.pengingat, 'panjang') + '<br><span class="kecil redup">' + PAR.zakat.pengingatFitrahHariSebelum + ' hari sebelum Idulfitri</span>'],
        ['Idulfitri (1 Syawal)', H.formatTanggal(jf.idulfitri, 'panjang') + '<br><span class="kecil redup">' + (jf.sisaHari > 0 ? jf.sisaHari + ' hari lagi' : jf.sisaHari === 0 ? 'Hari ini' : 'Sudah lewat') + '</span>']
      ]) + '<p class="kecil redup">' + esc(jf.keterangan) + '</p></div>';
    html += ui.kotakInfo('Zakat fitrah umumnya ditunaikan selama Ramadan dan paling lambat sebelum salat Idulfitri. Budget+ hanya mencatat; salurkan melalui BAZNAS, LAZ resmi, atau amil zakat di masjid.', 'emas', 'zakat');
    html += ui.disclaimer() + '</div></div>';
    return html;
  }

  function bayarFitrah(zf, tahun) { return bagianBayar(zf, '#/zakat/tandai?jenis=fitrah&periode=fitrah-' + tahun); }

  function perbaruiFitrah(f) {
    if (!f) return;
    var jiwa = Number(f.elements.jiwa.value) || 1;
    var perJiwa = BP.nilaiUang(f.elements.perJiwa);
    var zf = H.zakatFitrah(jiwa, perJiwa || PAR.zakat.fitrahPerJiwa);
    var t = document.getElementById('totalFitrah'), r = document.getElementById('rumusFitrah');
    if (t) t.textContent = rp(zf.total);
    if (r) r.textContent = zf.jiwa + ' jiwa × ' + rp(zf.perJiwa) + (perJiwa ? '' : ' (angka BAZNAS)');
    d().profil.anggotaKeluarga = jiwa;
    d().zakat.fitrahPerJiwa = perJiwa && perJiwa !== PAR.zakat.fitrahPerJiwa ? perJiwa : null;
    BP.simpan();
    var b = document.getElementById('bayarFitrah');
    if (b) b.innerHTML = bayarFitrah(zakatFitrah(b.getAttribute('data-tahun')), b.getAttribute('data-tahun'));
  }
  BP.saatLangkah.jiwa = function (v, inp) { perbaruiFitrah(inp.form); };
  BP.saatKetik.fitrah = function (el) { perbaruiFitrah(el.form); };
  form.fitrah = function (f) { perbaruiFitrah(f); BP.toast('Tersimpan'); };

  function tabRiwayatZakat() {
    var daftar = d().zakat.riwayat.slice().sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : 0; });
    if (!daftar.length) return '<div class="kartu">' + ui.kosong('zakat', 'Belum ada riwayat zakat', 'Zakat yang kamu tandai sudah dibayar akan tercatat di sini.') + '</div>';
    var perTahun = {};
    daftar.forEach(function (r) {
      var th = r.tanggal.slice(0, 4), x = perTahun[th] || (perTahun[th] = { nominal: 0, kali: 0 });
      x.nominal += r.nominal;
      x.kali++;
    });
    var tahun = Object.keys(perTahun).sort().reverse(), baru = perTahun[tahun[0]];
    // Tab ini sudah bernama Zakat, jadi kata "Zakat" di depan tiap catatan tidak diulang.
    function namaCatatan(label) { var x = label.replace(/^Zakat /, ''); return x.charAt(0).toUpperCase() + x.slice(1); }
    return '<div class="dua-kolom"><div class="tumpuk-16"><div class="kartu tumpuk-8"><span class="label redup">Zakat dibayar ' + tahun[0] + '</span>' +
      ui.besar(rp(baru.nominal), 'emas') + '<span class="kecil redup">' + baru.kali + ' pembayaran tercatat</span>' +
      (tahun.length > 1 ? rincian(tahun.slice(1, 4).map(function (th) { return ['Tahun ' + th, rp(perTahun[th].nominal)]; })) : '') +
      '</div></div><div class="tumpuk-16"><div class="kartu-daftar catatan-zakat">' + daftar.map(function (r) {
      return '<div class="baris-teman"><span class="ikon-bulat emas">' + ikon('zakat', 18) + '</span><div class="teks"><strong>' + esc(namaCatatan(r.label)) + '</strong>' +
        '<span class="ket">' + H.formatTanggal(r.tanggal, 'sedang') + ' · ' + esc(r.kanal) + (r.catatan ? ' · ' + esc(r.catatan) : '') + '</span></div>' +
        '<span class="sisi-kanan"><strong class="angka">' + rp(r.nominal) + '</strong>' +
        '<button type="button" class="tombol-ikon" data-aksi="hapus-zakat" data-id="' + esc(r.id) + '" aria-label="Hapus ' + esc(r.label) + '">' + ikon('sampah', 18) + '</button></span></div>';
    }).join('') + '</div><p class="kecil redup">' + esc(PAR.zakat.infoPajak) + '</p></div></div>';
  }

  aksi['hapus-zakat'] = function (el) {
    var id = el.getAttribute('data-id');
    var r = d().zakat.riwayat.filter(function (x) { return x.id === id; })[0];
    if (!r) return;
    BP.tanya({ judul: 'Hapus catatan zakat ini?', isi: esc(r.label) + ', ' + rp(r.nominal) + '.' + (r.trxId ? ' Catatan pengeluaran yang terhubung juga dihapus.' : ''), ya: 'Hapus', bahaya: true }).then(function (ok) {
      if (!ok) return;
      if (r.trxId) BP.hapusTrx(r.trxId);
      d().zakat.riwayat = d().zakat.riwayat.filter(function (x) { return x.id !== id; });
      BP.simpan();
      BP.toast('Catatan zakat dihapus');
      BP.renderUlang();
    });
  };

  /* ----- D-05 · Tandai sudah dibayar ----- */

  // status: tagihan, pembayaran yang sudah ada, dan sisanya.
  function infoZakat(jenis, periode) {
    if (jenis === 'penghasilan' && H.validISO(periode + '-01')) {
      return { label: 'Zakat penghasilan ' + H.namaBulan(periode), status: BP.zakatBulan(periode), tab: 'penghasilan&bulan=' + periode };
    }
    if (jenis === 'penghasilan-tahunan' && /^\d{4}$/.test(periode)) {
      var zt = BP.zakatTahun(periode), bIni = BP.bulanIni();
      return { label: 'Zakat penghasilan tahun ' + periode + (zt.bayar > 0 ? ' (kekurangan)' : ''), status: zt, tab: 'penghasilan&bulan=' + (periode === bIni.slice(0, 4) ? bIni : periode + '-12') };
    }
    if (jenis === 'simpanan' && H.validISO(periode)) {
      var x = H.statusHaul(d().zakat.simpanan, BP.hariIni()).selesai.filter(function (s) { return s.akhir === periode; })[0];
      return x ? { label: 'Zakat simpanan, haul berakhir ' + H.formatTanggal(periode, 'sedang'), status: BP.zakatHaul(x), haulMulai: x.mulai, tab: 'simpanan' } : null;
    }
    if (jenis === 'fitrah' && /^fitrah-\d{4}$/.test(periode)) {
      var zf = zakatFitrah(periode.slice(7));
      return { label: 'Zakat fitrah ' + periode.slice(7) + ' H (' + zf.jiwa + ' jiwa)', status: zf, tab: 'fitrah' };
    }
    return null;
  }

  hal['zakat/tandai'] = function (q) {
    var info = infoZakat(q.jenis, q.periode || '');
    if (!info) return { alihkan: '#/zakat' };
    var kembali = '#/zakat?tab=' + info.tab, s = info.status;
    if (s.lunas) {
      return { judul: 'Tandai sudah dibayar', kembali: kembali, nav: 'zakat m-zakat', html: '<div class="tumpuk-16 sempit">' + bagianBayar(s) + '<a class="tombol tombol-primer" href="#/zakat?tab=riwayat">Lihat riwayat zakat</a></div>' };
    }
    var kini = BP.hariIni();
    var html = '<form class="tumpuk-16 sempit" data-form="tandai-zakat" novalidate>' +
      '<input type="hidden" name="jenis" value="' + esc(q.jenis) + '"><input type="hidden" name="periode" value="' + esc(q.periode) + '">' +
      '<div class="kartu tumpuk-4"><span class="label redup">Jenis zakat</span><strong>' + esc(info.label) + '</strong>' +
        (s.kurang < s.tagihan ? '<span class="kecil redup">Sudah dibayar ' + rp(s.tagihan - s.kurang) + ' dari ' + rp(s.tagihan) + '</span>' : '') + '</div>' +
      ui.isianUang({ label: 'Nominal', nama: 'nominal', nilai: s.kurang || H.parseAngka(q.nominal), wajib: true }) +
      ui.isianTanggal({ label: 'Tanggal bayar', nama: 'tanggal', nilai: kini, maks: kini, judul: 'Dibayar tanggal berapa?' }) +
      '<fieldset><legend>Dibayar melalui</legend><div class="pilihan-kartu">' + PAR.zakat.kanal.map(function (k, i) {
        return '<label><input type="radio" name="kanal" value="' + esc(k) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(k) + '</span></label>';
      }).join('') + '</div></fieldset>' +
      '<label class="kolom"><span>Catatan (opsional)</span><input class="isian" name="catatan" maxlength="120" placeholder="Nomor bukti setor"></label>' +
      '<label class="cek"><input type="checkbox" name="catatPengeluaran" checked data-ganti="zakat-catat"><span>Catat juga sebagai pengeluaran<br><span class="kecil redup">Kategori Zakat & infak, supaya saldo dompetnya ikut berkurang.</span></span></label>' +
      '<div id="kolomDompetZakat">' + ui.pilihDompet({ nama: 'dompet', label: 'Dibayar dari', terpilih: BP.dompetPilihan() }) + '</div>' +
      ui.kotakInfo('Budget+ tidak menyalurkan zakat; ini hanya catatan riwayatmu. ' + esc(PAR.zakat.infoPajak), 'emas', 'zakat') +
      '<p class="galat" role="alert"></p><button class="tombol tombol-primer tombol-penuh" type="submit">Simpan</button></form>';
    return { judul: 'Tandai sudah dibayar', kembali: kembali, nav: 'zakat m-zakat', html: html };
  };

  BP.saatGanti['zakat-catat'] = function (el) {
    var k = document.getElementById('kolomDompetZakat');
    if (k) k.hidden = !el.checked;
  };

  form['tandai-zakat'] = function (f) {
    galat(f, '');
    var jenis = f.elements.jenis.value, periode = f.elements.periode.value;
    var info = infoZakat(jenis, periode);
    if (!info) { BP.ganti('#/zakat'); return; }
    if (info.status.lunas) { BP.toast('Zakat ini sudah ditandai dibayar.'); BP.kembali('#/zakat?tab=' + info.tab); return; }
    var nominal = BP.nilaiUang(f.elements.nominal), tanggal = f.elements.tanggal.value;
    if (nominal <= 0) return galat(f, 'Masukkan nominal lebih dari Rp0.', f.elements.nominal);
    if (!H.validISO(tanggal)) return galat(f, 'Pilih tanggal bayar yang valid.', f.elements.tanggal);
    if (tanggal > BP.hariIni()) return galat(f, 'Tanggal bayar tidak boleh setelah hari ini.', f.elements.tanggal);
    var r = { id: BP.uid(), jenis: jenis, periode: periode, label: info.label, nominal: nominal, tanggal: tanggal, kanal: BP.nilaiRadio(f, 'kanal') || PAR.zakat.kanal[0], catatan: f.elements.catatan.value.trim().slice(0, 120), trxId: null, haulMulai: info.haulMulai || null };
    var dompetId = BP.dompetDariForm(f, 'dompet');
    if (f.elements.catatPengeluaran.checked && !dompetId) return galat(f, 'Pilih dompet pembayarnya.', f.elements.dompet);
    if (f.elements.catatPengeluaran.checked) {
      var t = { id: BP.uid(), jenis: 'keluar', nominal: nominal, kategori: PAR.kategori.zakatInfak, tanggal: tanggal, catatan: info.label, sumber: 'manual', jadwalId: null, splitId: null, zakatId: r.id, dompetId: dompetId, dibuat: Date.now() };
      d().transaksi.push(t);
      r.trxId = t.id;
    }
    d().zakat.riwayat.push(r);
    BP.simpan();
    var sisa = infoZakat(jenis, periode).status.kurang;
    BP.toast(info.label + (sisa > 0 ? ' tercatat, masih kurang ' + rp(sisa) : ' tercatat sudah dibayar'), 'centang');
    BP.kembali('#/zakat?tab=' + info.tab);
  };

  /* ================= D-06 · Simulasi pensiun ================= */

  function kolomBulat(x, y, w, h, r) {
    r = Math.min(r, w / 2, h);
    return 'M' + x + ',' + (y + h) + 'V' + (y + r) + 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) + 'V' + (y + h) + 'Z';
  }

  function grafikPensiun(s) {
    var W = 320, T = 200, kiri = 8, kanan = 8, atas = 30, bawah = 26;
    var maks = s.target || 0;
    s.titik.forEach(function (t) { maks = Math.max(maks, t.nilai); });
    maks = Math.max(1, maks) * 1.1;
    var n = s.titik.length, slot = (W - kiri - kanan) / n, lebar = Math.min(48, slot * 0.56);
    function y(v) { return atas + (T - atas - bawah) * (1 - v / maks); }
    var label = 'Grafik nilai dana pensiun: ' + s.titik.map(function (t) { return 'usia ' + t.usia + ' ' + rp(t.nilai); }).join(', ') + (s.target ? '. Target ' + rp(s.target) : '');
    var out = '<svg class="grafik-pensiun" viewBox="0 0 ' + W + ' ' + T + '" role="img" aria-label="' + esc(label) + '">';
    out += '<line class="sumbu" x1="' + kiri + '" x2="' + (W - kanan) + '" y1="' + (T - bawah) + '" y2="' + (T - bawah) + '"/>';
    s.titik.forEach(function (t, i) {
      var cx = kiri + slot * i + slot / 2, yy = y(t.nilai), h = Math.max(2, T - bawah - yy);
      out += '<path class="kolom-grafik" style="--i:' + i + '" d="' + kolomBulat(cx - lebar / 2, T - bawah - h, lebar, h, 4) + '"><title>Usia ' + t.usia + ' (tahun ke-' + t.tahun + '): ' + rp(t.nilai) + '</title></path>';
      out += '<text x="' + cx + '" y="' + (T - bawah + 17) + '" text-anchor="middle">Usia ' + t.usia + '</text>';
      if (i === n - 1) out += '<text class="nilai" x="' + cx + '" y="' + (T - bawah - h - 8) + '" text-anchor="middle">' + esc(H.formatRingkas(t.nilai)) + '</text>';
    });
    if (s.target) {
      var ty = y(s.target);
      out += '<line class="target" x1="' + kiri + '" x2="' + (W - kanan) + '" y1="' + ty + '" y2="' + ty + '"/>';
      out += '<text class="label-target" x="' + kiri + '" y="' + (ty - 6) + '">Target ' + esc(H.formatRingkas(s.target)) + '</text>';
    }
    return out + '</svg>';
  }

  // Dompet pensiun yang ditautkan: saldonya menjadi dana awal simulasi.
  function dompetPensiun() {
    var w = BP.cariDompet(d().pensiun.dompetId);
    return w && !w.dihapus ? w : null;
  }
  function saldoPensiun() {
    var w = dompetPensiun();
    return w ? Math.max(0, BP.saldoDompet()[w.id] || 0) : 0;
  }

  function bacaPensiun(f) {
    var p = d().profil;
    var usia = f.elements.usia.value.trim() === '' ? null : Number(f.elements.usia.value);
    var usiaPensiun = f.elements.usiaPensiun.value.trim() === '' ? null : Number(f.elements.usiaPensiun.value);
    var imbal = H.parseDesimal(f.elements.imbal.value);
    return {
      setoran: BP.nilaiUang(f.elements.setoran), usia: usia, usiaPensiun: usiaPensiun,
      imbalPersen: isFinite(imbal) && imbal > 0 ? imbal : 0, target: BP.nilaiUang(f.elements.target), profil: p, saldoAwal: saldoPensiun()
    };
  }

  var IMBAL_MAKS = 30;
  // Kosong bila semua isian bisa dihitung. Yang salah disebutkan, bukan diganti diam-diam.
  function salahPensiun(m) {
    if (m.usia == null || m.usia < 10 || m.usia > 100) return 'Isi usia sekarang (10–100 tahun) untuk melihat simulasi.';
    if (m.usiaPensiun == null || m.usiaPensiun < 30 || m.usiaPensiun > 100 || m.usiaPensiun <= m.usia) return 'Usia pensiun harus 30–100 tahun dan lebih besar dari usia sekarang.';
    if (m.imbalPersen > IMBAL_MAKS) return 'Imbal hasil paling tinggi ' + IMBAL_MAKS + '% per tahun. Untuk rencana jangka panjang, pakai angka yang wajar.';
    return '';
  }

  function hasilPensiun(m) {
    var salah = salahPensiun(m);
    if (salah) return ui.kotakInfo(salah, m.usia == null ? '' : 'peringatan');
    var s = H.simulasiPensiun({ setoran: m.setoran, usia: m.usia, usiaPensiun: m.usiaPensiun, imbalPersen: m.imbalPersen, target: m.target, saldoAwal: m.saldoAwal });
    if (!m.setoran) {
      return ui.kotakInfo('Isi setoran per bulan untuk melihat simulasi.' + (s.setoranDibutuhkan ? ' Untuk mencapai target ' + rp(m.target) + ' dalam ' + s.tahun + ' tahun, setor sekitar <strong>' + rp(s.setoranDibutuhkan) + ' per bulan</strong>.' : ''));
    }
    var html = '<div class="kartu tumpuk-8"><span class="label redup">' + (s.pakaiImbal ? 'Perkiraan dana di usia ' : 'Total setoran di usia ') + m.usiaPensiun + '</span>' +
      ui.besar(rp(s.nilaiAkhir)) +
      '<span class="kecil redup">' + rp(m.setoran) + ' × 12 bulan × ' + s.tahun + ' tahun' + (s.pakaiImbal ? ' = ' + rp(s.totalSetoran) + ' setoran' : '') +
        (s.saldoAwal ? ', ditambah saldo dompet pensiun ' + rp(s.saldoAwal) : '') + (s.pakaiImbal ? ', ditambah perkiraan imbal hasil ' + H.formatPersen(s.imbal, 1) + ' per tahun' : '') + '</span>';
    if (s.target) {
      html += ui.progres(s.progresTarget, '', 'Progres terhadap target') +
        '<div class="baris-antara kecil"><span>' + H.formatPersenBatas(Math.min(s.progresTarget, 9.99)) + ' dari target</span><span class="angka">' + rp(s.target) + '</span></div>';
      html += s.nilaiAkhir < s.target
        ? ui.kotakInfo('Kurang ' + rp(s.target - s.nilaiAkhir) + '. Agar target tercapai, setor sekitar <strong>' + rp(s.setoranDibutuhkan) + ' per bulan</strong>' + (s.pakaiImbal ? ' dengan imbal hasil yang sama.' : '.'), 'emas')
        : ui.kotakInfo('Target tercapai dengan setoran ini.', '', 'centang');
    }
    html += '</div>';
    html += '<div class="kartu tumpuk-8"><h2>Perkembangan dana</h2>' + grafikPensiun(s) +
      '<table class="tabel"><caption class="sr">Tabel simulasi pensiun</caption><thead><tr><th scope="col">Usia</th><th scope="col">Tahun ke</th><th scope="col">Total setoran</th>' + (s.pakaiImbal ? '<th scope="col">Perkiraan dana</th>' : '') + '</tr></thead><tbody>' +
      s.titik.map(function (t) { return '<tr><td>' + t.usia + '</td><td>' + t.tahun + '</td><td>' + rp(t.setoran) + '</td>' + (s.pakaiImbal ? '<td>' + rp(t.nilai) + '</td>' : '') + '</tr>'; }).join('') +
      '</tbody></table></div>';
    html += ui.disclaimer('Simulasi memakai setoran tetap tiap bulan dan belum memperhitungkan inflasi.');
    return html;
  }

  var waktuSimpanPensiun = null;
  function simpanPensiun(f) {
    var m = bacaPensiun(f), dt = d();
    dt.pensiun.setoran = m.setoran || null;
    dt.pensiun.target = m.target || null;
    if (m.imbalPersen <= IMBAL_MAKS) dt.pensiun.imbal = m.imbalPersen || null;
    if (m.usia != null && m.usia >= 10 && m.usia <= 100) dt.profil.usia = m.usia;
    if (m.usiaPensiun != null && m.usiaPensiun >= 30 && m.usiaPensiun <= 100 && (dt.profil.usia == null || m.usiaPensiun > dt.profil.usia)) dt.profil.usiaPensiun = m.usiaPensiun;
    BP.simpan();
  }

  function hrefSetorPensiun(w, setoran) { return '#/pindah?ke=' + encodeURIComponent(w.id) + (setoran ? '&nominal=' + setoran : ''); }

  hal.pensiun = function (q) {
    var p = d().profil, ps = d().pensiun;
    // Setoran dari usulan alokasi disimpan sekali, lalu alamatnya diganti. Kalau tidak, membuka lagi halaman ini
    // lewat tombol kembali menimpa angka yang sudah diubah.
    var usulan = H.parseAngka(q.setoran);
    if (usulan) {
      ps.setoran = usulan;
      BP.simpan();
      return { alihkan: '#/pensiun' };
    }
    var setoran = ps.setoran || 0;
    var m = { setoran: setoran, usia: p.usia, usiaPensiun: p.usiaPensiun, imbalPersen: ps.imbal || 0, target: ps.target || 0, saldoAwal: saldoPensiun() };
    var wP = dompetPensiun(), kartuDompet;
    if (wP) {
      kartuDompet = '<div class="kartu tumpuk-8"><div class="baris lipat">' + ui.ikonDompet(wP) + '<div class="isi-penuh tumpuk-4"><span class="label redup">Dompet pensiun</span><strong>' + esc(wP.nama) + '</strong></div>' +
          '<strong class="angka">' + rp(m.saldoAwal) + '</strong></div>' +
        '<p class="kecil redup">Saldo dompet ini ikut dihitung sebagai dana awal simulasi.</p>' +
        '<div class="aksi-dua"><a class="tombol tombol-lembut" id="setorPensiun" href="' + hrefSetorPensiun(wP, setoran) + '">' + ikon('tambah', 18) + 'Setor</a>' +
        '<a class="tombol tombol-garis" href="#/dompet/detail?id=' + encodeURIComponent(wP.id) + '">Lihat dompet</a></div></div>';
    } else {
      var calon = BP.dompetAktif().filter(function (x) { return !x.bukuKas && x.id !== d().danaDarurat.dompetId && !BP.tujuanDompet(x.id); });
      kartuDompet = '<form class="kartu tumpuk-8" data-form="pensiun-tautkan" novalidate><h2>Simpan di dompet</h2>' +
        '<p class="kecil redup">Tautkan dompet di luar buku kas tempat dana pensiunmu disimpan. Saldonya jadi dana awal simulasi dan progres di halaman Tujuan.</p>' +
        (calon.length
          ? ui.pilihDompet({ nama: 'dompet', label: 'Dompet penyimpanan', labelDiAtas: true, judul: 'Simpan di dompet mana?', daftar: calon }) + '<p class="galat" role="alert"></p>' +
            '<div class="aksi-dua"><button class="tombol tombol-lembut" type="submit">Tautkan</button><a class="tombol tombol-garis" href="#/dompet/tambah?pakai=pensiun">Buat dompet baru</a></div>'
          : '<a class="tombol tombol-lembut tombol-penuh" href="#/dompet/tambah?pakai=pensiun">' + ikon('tambah', 18) + 'Buat dompet pensiun</a>') + '</form>';
    }
    var html = '<div class="dua-kolom"><form class="tumpuk-16" data-form="pensiun" novalidate><div class="kartu tumpuk-16"><h2>Data simulasi</h2>' +
      ui.isianUang({ label: 'Setoran per bulan', nama: 'setoran', nilai: setoran, ketik: 'pensiun', bantuan: 'Usulan alokasi menyarankan ' + H.formatPersen(PAR.alokasi.pos.filter(function (x) { return x.kunci === 'pensiun'; })[0].persen) + ' pendapatan untuk pensiun.' }) +
      '<div class="kisi-2">' +
        ui.isianAngka({ label: 'Usia sekarang', nama: 'usia', nilai: p.usia, akhiran: 'tahun', ketik: 'pensiun', placeholder: '22' }) +
        ui.isianAngka({ label: 'Usia pensiun', nama: 'usiaPensiun', nilai: p.usiaPensiun, akhiran: 'tahun', ketik: 'pensiun' }) +
      '</div>' +
      ui.isianUang({ label: 'Target dana pensiun (opsional)', nama: 'target', nilai: ps.target, ketik: 'pensiun', placeholder: H.formatAngka(PAR.pensiun.contohTarget), bantuan: 'Isi sesuai kebutuhanmu. Angka contoh ' + rp(PAR.pensiun.contohTarget) + ' hanya ilustrasi.' }) +
      '<label class="kolom"><span>Perkiraan imbal hasil per tahun (opsional)</span><span class="isian-akhiran"><input class="isian" name="imbal" inputmode="decimal" maxlength="5" autocomplete="off" placeholder="0" value="' + (ps.imbal ? String(ps.imbal).replace('.', ',') : '') + '" data-ubah="pensiun" aria-describedby="bantuImbal"><b>%</b></span>' +
        '<span class="bantuan" id="bantuImbal">Kosongkan untuk menghitung total setoran saja. Imbal hasil investasi tidak pasti dan bisa naik atau turun.</span></label>' +
      '</div></form><div class="tumpuk-16">' + kartuDompet + '<div class="tumpuk-16" id="hasilPensiun">' + hasilPensiun(m) + '</div></div></div>';
    return { judul: 'Simulasi pensiun', kembali: '#/lainnya', nav: 'lainnya m-pensiun', html: html };
  };

  BP.saatKetik.pensiun = function (el) {
    if (el.name === 'usia' || el.name === 'usiaPensiun') BP.bersihAngka(el, 3);
    if (el.name === 'imbal') {
      var v = el.value.replace(/[^0-9,.]/g, '').replace('.', ',');
      var i = v.indexOf(',');
      if (i >= 0) v = v.slice(0, i + 1) + v.slice(i + 1).replace(/,/g, '').slice(0, 2);
      if (v !== el.value) el.value = v;
    }
    var f = el.form, m = bacaPensiun(f);
    var hasil = document.getElementById('hasilPensiun'), setor = document.getElementById('setorPensiun');
    // Hitung ulang langsung saat mengetik, tanpa mengulang animasi grafik.
    if (hasil) { hasil.classList.add('tanpa-anim'); hasil.innerHTML = hasilPensiun(m); }
    if (setor) setor.setAttribute('href', hrefSetorPensiun(dompetPensiun(), m.setoran));
    clearTimeout(waktuSimpanPensiun);
    waktuSimpanPensiun = setTimeout(function () { simpanPensiun(f); }, 500);
  };
  form.pensiun = function (f) {
    var salah = salahPensiun(bacaPensiun(f));
    simpanPensiun(f);
    if (salah) { BP.toast(salah); return false; }
    BP.toast('Simulasi tersimpan', 'centang');
  };
  form['pensiun-tautkan'] = function (f) {
    galat(f, '');
    var id = f.elements.dompet ? f.elements.dompet.value : '';
    if (!BP.dompetBisaDipakai(id)) return galat(f, 'Pilih dompet terlebih dahulu.', f.elements.dompet);
    d().pensiun.dompetId = id;
    BP.simpan();
    BP.toast('Dana pensiun sekarang memakai saldo ' + BP.namaDompet(id), 'centang');
    BP.renderUlang();
  };

  /* ================= E-04 dan E-05 · Academy (kartu cerita + kuis) ================= */

  function topikAcademy(id) {
    var semua = window.BP_ACADEMY || [];
    for (var i = 0; i < semua.length; i++) if (semua[i].id === id) return { a: semua[i], i: i, semua: semua };
    return null;
  }
  function skorKuis(id) { return (d().academy.kuis || {})[id] || null; }

  hal.academy = function (q) {
    var semua = window.BP_ACADEMY || [], dibaca = d().academy.dibaca;
    // Hanya tingkat yang sudah ada materinya yang ditawarkan sebagai saringan.
    var adaTingkat = ['Dasar', 'Menengah', 'Lanjut'].filter(function (t) { return semua.some(function (a) { return a.tingkat === t; }); });
    var tingkat = adaTingkat.indexOf(q.tingkat) >= 0 ? q.tingkat : '';
    var daftar = tingkat ? semua.filter(function (a) { return a.tingkat === tingkat; }) : semua;
    var selesai = semua.filter(function (a) { return dibaca.indexOf(a.id) >= 0; }).length;
    var bulat = '<div class="deret-cerita" role="list" aria-label="Kartu cerita">' + semua.map(function (a) {
      var sudah = dibaca.indexOf(a.id) >= 0;
      return '<a role="listitem" class="bulat-cerita' + (sudah ? ' sudah' : '') + '" href="#/academy/baca?id=' + a.id + '" aria-label="' + esc(a.judul + (sudah ? ', sudah selesai' : ', belum dibaca')) + '">' +
        '<span class="cincin"><span class="isi-bulat cerita-' + a.warna + '">' + ikon(a.cerita[0].ikon, 26) + '</span></span><span class="nama">' + esc(a.pendek || a.judul) + '</span></a>';
    }).join('') + '</div>';
    var html = '<div class="tumpuk-16 sempit">' + bulat +
      '<div class="kartu tumpuk-8"><span class="label redup">Progres belajar</span><strong>' + selesai + ' dari ' + semua.length + ' topik selesai</strong>' + ui.progres(semua.length ? selesai / semua.length : 0, '', 'Progres belajar') + '</div>' +
      '<p class="redup">Belajar lewat kartu cerita singkat: geser atau ketuk untuk lanjut, lalu jawab kuis kecil di akhir. Tiap topik juga punya versi artikel.</p>' +
      '<nav class="segmen" aria-label="Tingkat materi">' + [''].concat(adaTingkat).map(function (t) {
        return '<a href="#/academy' + (t ? '?tingkat=' + t : '') + '"' + (t === tingkat ? ' aria-current="page"' : '') + '>' + (t || 'Semua') + '</a>';
      }).join('') + '</nav>' +
      daftar.map(function (a) {
        var sudah = dibaca.indexOf(a.id) >= 0, sk = skorKuis(a.id);
        return '<article class="kartu tumpuk-8"><div class="baris" style="gap:12px;align-items:flex-start">' +
          '<span class="ikon-kotak cerita-' + a.warna + '" style="color:#fff">' + ikon(a.cerita[0].ikon, 24) + '</span>' +
          '<div class="isi-penuh tumpuk-4"><div class="baris" style="gap:8px;flex-wrap:wrap">' + ui.pil(a.tingkat, 'netral') + '<span class="kecil redup">' + a.cerita.length + ' slide · kuis ' + a.kuis.length + ' soal</span>' +
          (sudah ? ui.pil(sk ? 'Selesai · skor ' + sk.benar + '/' + sk.total : 'Sudah dibaca') : '') + '</div>' +
          '<h2>' + esc(a.judul) + '</h2><p class="redup">' + esc(a.ringkas) + '</p></div></div>' +
          '<div class="baris" style="gap:16px;flex-wrap:wrap"><a class="tombol tombol-primer tombol-kecil" href="#/academy/baca?id=' + a.id + '">' + ikon(sudah ? 'ulang' : 'putar', 18) + (sudah ? 'Ulangi cerita' : 'Mulai cerita') + '</a>' +
          '<a class="tautan kecil" href="#/academy/artikel?id=' + a.id + '">Baca versi artikel</a></div></article>';
      }).join('') + '</div>';
    return { judul: 'Academy', kembali: '#/lainnya', nav: 'lainnya m-academy', html: html };
  };

  /* ----- Kartu cerita ----- */

  var cerita = null; // { id, i, jawab: [] }

  function jumlahSlide(a) { return a.cerita.length + a.kuis.length + 1; }

  function htmlSlide(a, i) {
    var nCerita = a.cerita.length, nKuis = a.kuis.length;
    if (i < nCerita) {
      var c = a.cerita[i];
      return '<div class="cerita-isi' + (c.sampul ? ' sampul' : '') + '">' +
        '<span class="cerita-gambar" aria-hidden="true">' + ikon(c.ikon, c.sampul ? 48 : 40) + '</span>' +
        (c.sampul ? '<span class="cerita-label">' + esc(a.tingkat) + ' · ' + a.menit + ' menit</span>' : '<span class="sr">Slide ' + (i + 1) + ' dari ' + jumlahSlide(a) + '</span>') +
        '<h2>' + esc(c.judul) + '</h2><p>' + esc(c.teks) + '</p>' +
        (c.sorot ? '<div class="cerita-sorot angka">' + esc(c.sorot) + '</div>' : '') +
        (c.sampul ? '<p class="cerita-petunjuk"><span class="ikon-geser" aria-hidden="true">' + ikon('kiri', 18) + '</span>Geser atau ketuk sisi kanan untuk lanjut</p>' : '') +
        '</div>';
    }
    if (i < nCerita + nKuis) {
      var k = i - nCerita, soal = a.kuis[k], jawab = cerita.jawab[k];
      return '<div class="cerita-isi kuis"><span class="cerita-label">Kuis ' + (k + 1) + ' dari ' + nKuis + '</span><h2>' + esc(soal.tanya) + '</h2>' +
        '<div class="cerita-pilihan" role="group" aria-label="Pilihan jawaban">' + soal.pilihan.map(function (p, j) {
          var kelas = '';
          if (jawab != null) kelas = j === soal.benar ? ' benar' : j === jawab ? ' salah' : ' redam';
          return '<button type="button" class="pilihan' + kelas + '" data-aksi="cerita-jawab" data-k="' + k + '" data-p="' + j + '"' + (jawab != null ? ' disabled' : '') + '>' +
            '<span class="huruf" aria-hidden="true">' + 'ABC'.charAt(j) + '</span><span>' + esc(p) + '</span></button>';
        }).join('') + '</div>' +
        '<div class="cerita-jelas" ' + (jawab == null ? 'hidden' : '') + ' role="status">' + (jawab == null ? '' : penjelasan(soal, jawab)) + '</div></div>';
    }
    var benar = 0;
    a.kuis.forEach(function (s, j) { if (cerita.jawab[j] === s.benar) benar++; });
    var sempurna = benar === nKuis;
    var pesan = sempurna ? 'Mantap! Kamu sudah paham dasar-dasarnya.' : benar > 0 ? 'Hampir! Baca lagi bagian yang terlewat.' : 'Tidak apa-apa, coba ulangi ceritanya.';
    var t = topikAcademy(a.id), next = t && t.semua[t.i + 1];
    return '<div class="cerita-isi hasil' + (sempurna ? ' sempurna' : '') + '">' +
      (sempurna ? '<div class="konfeti" aria-hidden="true">' + new Array(14).join('<i></i>') + '</div>' : '') +
      '<span class="cerita-gambar" aria-hidden="true">' + ikon(sempurna ? 'mahkota' : 'buku', 44) + '</span>' +
      '<span class="cerita-label">Hasil kuis</span><h2 class="angka">' + benar + ' dari ' + nKuis + ' benar</h2><p>' + pesan + '</p>' +
      '<div class="cerita-aksi">' +
        (next ? '<a class="tombol cerita-tombol-utama" href="#/academy/baca?id=' + next.id + '" data-aksi="cerita-pindah">Topik berikutnya: ' + esc(next.judul) + '</a>' : '<a class="tombol cerita-tombol-utama" href="#/academy">Kembali ke Academy</a>') +
        '<button type="button" class="tombol cerita-tombol-garis" data-aksi="cerita-ulang">Ulangi cerita</button>' +
        '<a class="cerita-tautan" href="#/academy/artikel?id=' + a.id + '" data-aksi="cerita-pindah">Baca versi artikel</a>' +
      '</div></div>';
  }

  function penjelasan(soal, jawab) {
    var ok = jawab === soal.benar;
    return '<strong>' + (ok ? 'Benar!' : 'Belum tepat.') + '</strong> ' + esc(soal.jelas);
  }

  function slideBolehMaju(a) {
    var nCerita = a.cerita.length;
    if (cerita.i >= nCerita && cerita.i < nCerita + a.kuis.length) return cerita.jawab[cerita.i - nCerita] != null;
    return cerita.i < jumlahSlide(a) - 1;
  }

  function tampilSlide(arah) {
    var el = document.getElementById('cerita');
    if (!el || !cerita) return;
    var t = topikAcademy(cerita.id);
    if (!t) return;
    var a = t.a, n = jumlahSlide(a);
    var panggung = el.querySelector('.cerita-panggung');
    panggung.innerHTML = htmlSlide(a, cerita.i);
    var isi = panggung.firstChild;
    if (arah && isi) isi.classList.add(arah > 0 ? 'dari-kanan' : 'dari-kiri');
    el.querySelectorAll('.cerita-progres > span').forEach(function (s, j) {
      s.className = j < cerita.i ? 'lewat' : j === cerita.i ? 'kini' : '';
    });
    el.querySelector('.cerita-hitung').textContent = (cerita.i + 1) + ' / ' + n;
    var mundur = el.querySelector('[data-aksi="cerita-mundur"].cerita-nav');
    if (mundur) mundur.disabled = cerita.i === 0;
    var lanjut = el.querySelector('.cerita-lanjut');
    var diKuis = cerita.i >= a.cerita.length && cerita.i < a.cerita.length + a.kuis.length;
    var terakhir = cerita.i === n - 1;
    // Di slide hasil, tombol utama menjadi "Selesai" untuk menutup cerita.
    lanjut.disabled = !terakhir && !slideBolehMaju(a);
    lanjut.textContent = terakhir ? 'Selesai' : diKuis && cerita.jawab[cerita.i - a.cerita.length] == null ? 'Pilih jawaban' : cerita.i === n - 2 ? 'Lihat hasil' : 'Lanjut';
    if (terakhir) selesaiCerita(a);
  }

  function selesaiCerita(a) {
    var dt = d(), benar = 0;
    a.kuis.forEach(function (s, j) { if (cerita.jawab[j] === s.benar) benar++; });
    if (dt.academy.dibaca.indexOf(a.id) < 0) dt.academy.dibaca.push(a.id);
    if (!dt.academy.kuis) dt.academy.kuis = {};
    var lama = dt.academy.kuis[a.id];
    if (!lama || benar >= lama.benar) dt.academy.kuis[a.id] = { benar: benar, total: a.kuis.length, tanggal: BP.hariIni() };
    BP.simpan();
  }

  function geserCerita(arah) {
    if (!cerita) return;
    var t = topikAcademy(cerita.id);
    if (!t) return;
    var n = jumlahSlide(t.a);
    if (arah > 0) {
      if (!slideBolehMaju(t.a)) { goyang(); return; }
      cerita.i = Math.min(n - 1, cerita.i + 1);
    } else {
      if (cerita.i === 0) { goyang(); return; }
      cerita.i = Math.max(0, cerita.i - 1);
    }
    tampilSlide(arah);
  }
  BP.geserCerita = geserCerita;

  function goyang() {
    var p = document.querySelector('.cerita-panggung .cerita-isi');
    if (!p) return;
    p.classList.remove('goyang');
    void p.offsetWidth;
    p.classList.add('goyang');
  }

  hal['academy/baca'] = function (q) {
    var t = topikAcademy(q.id);
    if (!t) return ui.tidakDitemukan('Materi tidak ditemukan', 'Pilih topik dari daftar Academy.', '#/academy', 'Ke Academy', 'lainnya m-academy');
    var a = t.a, n = jumlahSlide(a);
    // Mulai dari awal bila topik berbeda, atau bila terakhir kali sudah sampai slide hasil.
    if (!cerita || cerita.id !== a.id || cerita.i >= n - 1) cerita = { id: a.id, i: 0, jawab: [] };
    var html = '<div class="cerita-latar"><section class="cerita cerita-' + a.warna + '" id="cerita" aria-roledescription="kartu cerita" aria-label="' + esc(a.judul) + '">' +
      '<div class="cerita-kepala"><div class="cerita-progres" aria-hidden="true">' + new Array(n + 1).join('<span><i></i></span>') + '</div>' +
        '<div class="cerita-info"><span class="cerita-ikon" aria-hidden="true">' + ikon(a.cerita[0].ikon, 18) + '</span>' +
        '<div class="isi-penuh"><h1>' + esc(a.judul) + '</h1><span>Academy · ' + esc(a.tingkat) + '</span></div>' +
        '<a class="cerita-tutup" href="#/academy" data-aksi="cerita-tutup" aria-label="Tutup cerita" aria-keyshortcuts="Escape" title="Tutup (Esc)">' + ikon('tutup', 22) + '</a></div></div>' +
      '<div class="cerita-panggung" aria-live="polite"></div>' +
      '<div class="cerita-kaki"><button type="button" class="cerita-nav" data-aksi="cerita-mundur" aria-label="Slide sebelumnya">' + ikon('kiri', 22) + '</button>' +
        '<span class="cerita-hitung angka" aria-hidden="true"></span>' +
        '<button type="button" class="tombol cerita-lanjut" data-aksi="cerita-maju">Lanjut</button></div>' +
      '</section></div>';
    return {
      judul: a.judul, nav: 'lainnya m-academy', tanpaNav: true, layarPenuh: true, kelasHalaman: 'mode-cerita', html: html,
      setelah: function (main) {
        tampilSlide(0);
        var el = main.querySelector('#cerita');
        var panggung = el.querySelector('.cerita-panggung');
        // Ketuk sisi kiri untuk mundur, sisi kanan untuk maju (pola story).
        panggung.addEventListener('click', function (e) {
          if (e.target.closest('button, a, input, label')) return;
          if (BP.baruSajaGeser && BP.baruSajaGeser()) return;
          var r = panggung.getBoundingClientRect();
          geserCerita(e.clientX - r.left < r.width * 0.3 ? -1 : 1);
        });
        if (BP.pasangGeser) {
          BP.pasangGeser(panggung, {
            gerak: function (dx) { var isi = panggung.firstChild; if (isi) { isi.style.transition = 'none'; isi.style.transform = 'translateX(' + dx * 0.5 + 'px)'; isi.style.opacity = String(1 - Math.min(Math.abs(dx) / 600, 0.3)); } },
            batal: function () { var isi = panggung.firstChild; if (isi) { isi.style.transition = ''; isi.style.transform = ''; isi.style.opacity = ''; } },
            jadi: function (arah) { geserCerita(arah); }
          });
        }
        // Komputer dan tablet: klik area gelap di luar kartu untuk menutup.
        var latar = el.parentNode;
        latar.addEventListener('click', function (e) { if (e.target === latar) tutupCerita(); });
        // HP: geser kartu ke bawah untuk menutup.
        pasangGeserTutup(el, panggung);
        try { el.querySelector('.cerita-lanjut').focus({ preventScroll: true }); } catch (e) { /* abaikan */ }
      }
    };
  };

  // Menutup cerita selalu berhasil: mundur lewat riwayat bila bisa, kalau tidak langsung ke Academy.
  var sedangMenutup = false;
  function tutupCerita() {
    if (!document.getElementById('cerita') || sedangMenutup) return;
    sedangMenutup = true;
    setTimeout(function () { sedangMenutup = false; }, 700);
    BP.kembali('#/academy');
  }
  BP.tutupCerita = tutupCerita;

  function pasangGeserTutup(el, panggung) {
    var x0 = 0, y0 = 0, t0 = 0, dy = 0, mode = null;
    function kembalikanPosisi() {
      el.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1), opacity .22s ease';
      el.style.transform = '';
      el.style.opacity = '';
      setTimeout(function () { el.style.transition = ''; }, 240);
    }
    el.addEventListener('touchstart', function (e) {
      mode = null;
      if (e.touches.length !== 1) return;
      // Isi yang sedang tergulir ke bawah tetap bisa digulir naik; tutup hanya dari posisi paling atas.
      if (panggung.contains(e.target) && panggung.scrollTop > 0) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); dy = 0; mode = 'mungkin';
    }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      if (!mode || mode === 'batal') return;
      if (e.touches.length !== 1) { if (mode === 'tutup') kembalikanPosisi(); mode = 'batal'; return; }
      var ddx = e.touches[0].clientX - x0, ddy = e.touches[0].clientY - y0;
      if (mode === 'mungkin') {
        if (Math.abs(ddx) < 10 && Math.abs(ddy) < 10) return;
        if (ddy > 0 && ddy > Math.abs(ddx) * 1.3) mode = 'tutup';
        else { mode = 'batal'; return; }
      }
      if (e.cancelable) e.preventDefault();
      dy = Math.max(0, ddy);
      if (BP.kurangiGerak && BP.kurangiGerak()) return;
      el.style.transition = 'none';
      el.style.transform = 'translateY(' + (dy * 0.85).toFixed(1) + 'px) scale(' + (1 - Math.min(dy / 2400, 0.06)).toFixed(3) + ')';
      el.style.opacity = String(1 - Math.min(dy / 900, 0.35));
    }, { passive: false });
    el.addEventListener('touchend', function () {
      if (mode !== 'tutup') { mode = null; return; }
      mode = null;
      var v = dy / Math.max(1, Date.now() - t0);
      if (dy > 120 || (dy > 50 && v > 0.5)) {
        try { if (navigator.vibrate) navigator.vibrate(8); } catch (x) { /* abaikan */ }
        if (BP.kurangiGerak && BP.kurangiGerak()) { tutupCerita(); return; }
        el.style.transition = 'transform .18s ease-in, opacity .18s ease-in';
        el.style.transform = 'translateY(45%) scale(.94)';
        el.style.opacity = '0';
        setTimeout(tutupCerita, 150);
      } else kembalikanPosisi();
    });
    el.addEventListener('touchcancel', function () { if (mode === 'tutup') kembalikanPosisi(); mode = null; });
  }

  aksi['cerita-tutup'] = function () { tutupCerita(); };
  aksi['cerita-maju'] = function () {
    var t = cerita && topikAcademy(cerita.id);
    if (t && cerita.i === jumlahSlide(t.a) - 1) { tutupCerita(); return; }
    geserCerita(1);
  };
  aksi['cerita-mundur'] = function () { geserCerita(-1); };
  aksi['cerita-ulang'] = function () {
    if (!cerita) return;
    cerita.i = 0;
    cerita.jawab = [];
    tampilSlide(-1);
    var l = document.querySelector('.cerita-lanjut');
    if (l) { try { l.focus({ preventScroll: true }); } catch (x) { l.focus(); } }
  };
  aksi['cerita-pindah'] = function (el) {
    cerita = null;
    BP.ganti(el.getAttribute('href'));
  };
  aksi['cerita-jawab'] = function (el) {
    if (!cerita) return;
    var t = topikAcademy(cerita.id);
    var k = Number(el.getAttribute('data-k')), p = Number(el.getAttribute('data-p'));
    if (!t || cerita.jawab[k] != null) return;
    cerita.jawab[k] = p;
    var soal = t.a.kuis[k];
    var wadah = el.closest('.cerita-isi');
    wadah.querySelectorAll('.pilihan').forEach(function (b, j) {
      b.disabled = true;
      b.classList.add(j === soal.benar ? 'benar' : j === p ? 'salah' : 'redam');
      if (j === soal.benar || j === p) b.classList.add('baru');
    });
    var jelas = wadah.querySelector('.cerita-jelas');
    jelas.innerHTML = penjelasan(soal, p);
    jelas.hidden = false;
    try { if (navigator.vibrate) navigator.vibrate(p === soal.benar ? 12 : [10, 40, 10]); } catch (e) { /* abaikan */ }
    var lanjut = document.querySelector('.cerita-lanjut');
    if (lanjut) {
      lanjut.disabled = false;
      lanjut.textContent = cerita.i === jumlahSlide(t.a) - 2 ? 'Lihat hasil' : 'Lanjut';
      try { lanjut.focus({ preventScroll: true }); } catch (x) { lanjut.focus(); }
    }
  };

  document.addEventListener('keydown', function (e) {
    if (!document.getElementById('cerita') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (document.querySelector('dialog[open]')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); geserCerita(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); geserCerita(-1); }
    else if (e.key === 'Escape') { e.preventDefault(); tutupCerita(); }
  });

  /* ----- Versi artikel ----- */

  hal['academy/artikel'] = function (q) {
    var t = topikAcademy(q.id);
    if (!t) return ui.tidakDitemukan('Artikel tidak ditemukan', 'Pilih topik dari daftar Academy.', '#/academy', 'Ke Academy', 'lainnya m-academy');
    var a = t.a, next = t.semua[t.i + 1], sudah = d().academy.dibaca.indexOf(a.id) >= 0;
    var html = '<article class="artikel sempit"><div class="baris" style="gap:8px">' + ui.pil(a.tingkat, 'netral') + '<span class="kecil redup">' + a.menit + ' menit baca</span></div>' +
      '<h2>' + esc(a.judul) + '</h2>' +
      '<a class="kartu kartu-tautan baris" href="#/academy/baca?id=' + a.id + '"><span class="ikon-kotak cerita-' + a.warna + '" style="color:#fff">' + ikon('putar', 22) + '</span><span class="isi-penuh tumpuk-4"><strong>Lebih suka versi singkat?</strong><span class="kecil redup">' + a.cerita.length + ' kartu cerita dan kuis ' + a.kuis.length + ' soal</span></span></a>' +
      '<p>' + esc(a.pembuka) + '</p>' +
      a.bagian.map(function (b) { return '<h3>' + esc(b[0]) + '</h3><p>' + esc(b[1]) + '</p>'; }).join('') +
      '<div class="kartu tumpuk" style="margin-top:8px"><h3 style="margin:0">Yang perlu diingat</h3>' + a.ingat.map(function (x) {
        return '<div class="poin"><span class="ikon-bulat" style="width:32px;height:32px">' + ikon('centang', 18) + '</span><div class="tumpuk-4"><strong>' + esc(x[0]) + '</strong><span class="redup">' + esc(x[1]) + '</span></div></div>';
      }).join('') + '</div>' +
      '<button type="button" class="tombol ' + (sudah ? 'tombol-garis' : 'tombol-primer') + ' tombol-penuh" data-aksi="tandai-baca" data-id="' + a.id + '">' + (sudah ? 'Tandai belum dibaca' : ikon('centang', 20) + 'Tandai selesai dibaca') + '</button>' +
      (next ? '<a class="kartu kartu-tautan tumpuk-4" href="#/academy/artikel?id=' + next.id + '"><span class="label redup">Artikel berikutnya</span><strong>' + esc(next.judul) + '</strong></a>' : '') +
      '</article>';
    return { judul: 'Academy', kembali: '#/academy', nav: 'lainnya m-academy', html: html };
  };

  aksi['tandai-baca'] = function (el) {
    var id = el.getAttribute('data-id'), daftar = d().academy.dibaca, i = daftar.indexOf(id);
    if (i >= 0) daftar.splice(i, 1); else daftar.push(id);
    BP.simpan();
    BP.toast(i >= 0 ? 'Ditandai belum dibaca' : 'Artikel selesai dibaca', i >= 0 ? '' : 'centang');
    BP.renderUlang();
  };

  /* ================= E-01 dan E-02 · Split bill ================= */

  function piutangBill(b) {
    return b.teman.reduce(function (a, t) { return a + (t.lunas ? 0 : t.bagian); }, 0);
  }
  // Bagianmu dicatat sebagai pengeluaran, kecuali bila Rp0 atau catatannya sudah dihapus dari Riwayat.
  function ketBagianku(b) {
    return b.trxId ? 'Dicatat sebagai pengeluaran' : b.bagianSaya > 0 ? 'Catatan pengeluarannya sudah dihapus' : 'Kamu tidak ikut membayar';
  }

  hal['split-bill'] = function () {
    var daftar = d().splitBill.slice().sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : 0; });
    var piutang = 0, belum = 0;
    daftar.forEach(function (b) { b.teman.forEach(function (t) { if (!t.lunas && t.bagian > 0) { piutang += t.bagian; belum++; } }); });
    var html = '<div class="tumpuk-16 sempit">' +
      '<div class="kartu tumpuk-4"><span class="label redup">Piutang dari teman</span>' + ui.besar(rp(piutang)) + '<span class="kecil redup">' + (belum ? belum + ' bagian belum lunas' : 'Semua sudah lunas') + '</span></div>' +
      '<a class="tombol tombol-primer tombol-penuh" href="#/split-bill/baru">' + ikon('tambah', 20) + 'Buat split bill</a>' +
      (daftar.length ? '<div class="kartu-daftar">' + daftar.map(function (b) {
        var sisa = piutangBill(b);
        return ui.barisMenu({
          href: '#/split-bill/detail?id=' + encodeURIComponent(b.id), ikon: 'struk', judul: b.judul,
          ket: H.formatTanggal(b.tanggal, 'sedang') + ' · ' + rp(b.total) + ' · ' + (b.teman.length + 1) + ' orang',
          kanan: sisa > 0 ? ui.pil('Piutang ' + rp(sisa), 'emas') : ui.pil('Lunas')
        });
      }).join('') + '</div>' : '<div class="kartu">' + ui.kosong('struk', 'Belum ada split bill', 'Bagi tagihan makan bersama atau patungan dengan teman.') + '</div>') +
      ui.kotakInfo('Pembayaran ke teman terjadi di luar aplikasi. Budget+ hanya mencatat siapa yang sudah lunas.') + '</div>';
    return { judul: 'Split bill', kembali: '#/lainnya', nav: 'lainnya m-split', html: html };
  };

  var MAKS_TEMAN = 30;
  function barisTeman(no) {
    return '<div class="baris-teman" data-teman><span class="ikon-bulat" aria-hidden="true">' + ikon('profil', 18) + '</span>' +
      '<div class="teks"><label class="sr" for="tm-' + no + '">Nama teman</label><input class="isian" id="tm-' + no + '" name="namaTeman" maxlength="40" placeholder="Teman ' + no + '" autocomplete="off">' +
      '<span class="ket bagian-rata angka"></span>' +
      '<span class="isian-awalan bagian-manual" hidden><b>Rp</b><input class="isian" name="bagianTeman" data-uang data-ubah="split" inputmode="numeric" autocomplete="off" placeholder="0" aria-label="Bagian teman"></span></div>' +
      '<button type="button" class="tombol-ikon" data-aksi="hapus-teman" aria-label="Hapus teman ini">' + ikon('tutup', 18) + '</button></div>';
  }

  hal['split-bill/baru'] = function () {
    var kini = BP.hariIni();
    var html = '<form class="tumpuk-16 sempit" data-form="split-baru" novalidate>' +
      '<label class="kolom"><span>Nama tagihan</span><input class="isian" name="judul" maxlength="60" placeholder="Contoh: Makan bersama"></label>' +
      '<div class="kisi-2">' + ui.isianTanggal({ label: 'Tanggal', nama: 'tanggal', nilai: kini }) +
        ui.isianKategori({ label: 'Kategori bagianmu', nama: 'kategori', jenis: 'keluar', nilai: 'Makanan', judul: 'Kategori bagianmu' }) + '</div>' +
      ui.pilihDompet({ nama: 'dompet', label: 'Dibayar dari', terpilih: BP.dompetPilihan() }) +
      '<fieldset class="kartu tumpuk"><legend class="sr">Rincian dari struk</legend><h2 style="font-size:15px" aria-hidden="true">Rincian dari struk</h2>' +
        ui.isianUang({ label: 'Subtotal', nama: 'subtotal', ketik: 'split', wajib: true }) +
        '<div class="kisi-2">' + ui.isianUang({ label: 'Pajak', nama: 'pajak', ketik: 'split' }) + ui.isianUang({ label: 'Biaya layanan', nama: 'layanan', ketik: 'split' }) + '</div>' +
        '<div class="baris-antara"><span class="tebal">Total tagihan</span><strong class="angka" id="totalSplit" aria-live="polite">Rp0</strong></div></fieldset>' +
      '<fieldset class="tumpuk-8"><legend>Dibagi dengan (<span id="jumlahOrang">2</span> orang termasuk kamu)</legend>' +
        '<div class="kartu-daftar" id="daftarTeman">' +
          '<div class="baris-teman"><span class="ikon-bulat" aria-hidden="true">' + ikon('profil', 18) + '</span><div class="teks"><strong>Kamu</strong><span class="ket bagian-rata angka" id="bagianSayaRata"></span>' +
            '<span class="isian-awalan bagian-manual" hidden><b>Rp</b><input class="isian" name="bagianSaya" data-uang data-ubah="split" inputmode="numeric" autocomplete="off" placeholder="0" aria-label="Bagianmu"></span></div></div>' +
          barisTeman(1) +
        '</div>' +
        '<button type="button" class="tombol tombol-lembut" data-aksi="tambah-teman">' + ikon('tambah', 18) + 'Tambah teman</button></fieldset>' +
      '<fieldset><legend>Cara bagi</legend><div class="segmen" role="radiogroup" aria-label="Cara bagi">' + ui.radioSegmen('cara', [['rata', 'Bagi rata'], ['manual', 'Atur per orang']], 'rata', 'cara-split') + '</div></fieldset>' +
      '<div class="kartu tumpuk-4" id="ringkasSplit" aria-live="polite"></div>' +
      ui.kotakInfo('Pembayaran ke teman terjadi di luar aplikasi. Budget+ hanya mencatat siapa yang sudah lunas. Bagianmu dicatat sebagai pengeluaran.') +
      '<p class="galat" role="alert"></p><button class="tombol tombol-primer tombol-penuh" type="submit">Simpan split bill</button></form>';
    return {
      judul: 'Buat split bill', kembali: '#/split-bill', nav: 'lainnya m-split', html: html,
      setelah: function (main) { hitungSplit(main.querySelector('form[data-form="split-baru"]')); }
    };
  };

  function hitungSplit(f) {
    if (!f) return null;
    var total = H.totalTagihan(BP.nilaiUang(f.elements.subtotal), BP.nilaiUang(f.elements.pajak), BP.nilaiUang(f.elements.layanan));
    var baris = f.querySelectorAll('[data-teman]');
    var n = baris.length + 1;
    var cara = BP.nilaiRadio(f, 'cara') === 'manual' ? 'manual' : 'rata';
    document.getElementById('totalSplit').textContent = rp(total);
    document.getElementById('jumlahOrang').textContent = n;
    f.querySelectorAll('.bagian-manual').forEach(function (el) { el.hidden = cara !== 'manual'; });
    f.querySelectorAll('.bagian-rata').forEach(function (el) { el.hidden = cara !== 'rata'; });
    var ringkas = document.getElementById('ringkasSplit');
    var hasil = { total: total, cara: cara, n: n };
    if (cara === 'rata') {
      var br = H.bagiRata(total, n);
      f.querySelectorAll('[data-teman] .bagian-rata').forEach(function (el) { el.textContent = total ? rp(br.perOrang) : ''; });
      var saya = document.getElementById('bagianSayaRata');
      if (saya) saya.textContent = total ? rp(br.bagianSaya) + ', dicatat sebagai pengeluaran' : 'Bagianmu dicatat sebagai pengeluaran';
      ringkas.innerHTML = total ? '<strong class="angka">' + rp(br.perOrang) + ' per orang</strong><span class="kecil redup">' + n + ' orang · bagi rata' + (br.sisa ? ' · sisa pembulatan ' + rp(br.sisa) + ' masuk ke bagianmu' : '') + '</span>' : '<span class="kecil redup">Isi subtotal dari struk untuk melihat pembagian.</span>';
      hasil.bagianSaya = br.bagianSaya;
      hasil.bagianTeman = [];
      baris.forEach(function () { hasil.bagianTeman.push(br.perOrang); });
    } else {
      var saya2 = BP.nilaiUang(f.elements.bagianSaya), jumlah = saya2;
      hasil.bagianTeman = [];
      baris.forEach(function (b) { var v = BP.nilaiUang(b.querySelector('input[name="bagianTeman"]')); hasil.bagianTeman.push(v); jumlah += v; });
      hasil.bagianSaya = saya2;
      hasil.terbagi = jumlah;
      var selisih = total - jumlah;
      ringkas.innerHTML = '<strong class="angka ' + (selisih === 0 && total > 0 ? 'primer' : 'merah') + '">Terbagi ' + rp(jumlah) + ' dari ' + rp(total) + '</strong>' +
        '<span class="kecil redup">' + (selisih === 0 ? (total ? 'Pas, semua bagian sudah terisi.' : 'Isi subtotal dari struk.') : selisih > 0 ? 'Masih kurang ' + rp(selisih) + '.' : 'Kelebihan ' + rp(-selisih) + '.') + '</span>';
    }
    return hasil;
  }

  BP.saatKetik.split = function (el) { hitungSplit(el.form); };
  BP.saatGanti['cara-split'] = function (el) { hitungSplit(el.form); };

  aksi['tambah-teman'] = function () {
    var f = document.querySelector('form[data-form="split-baru"]');
    if (!f) return;
    var daftar = f.querySelector('#daftarTeman');
    var jumlah = f.querySelectorAll('[data-teman]').length;
    if (jumlah >= MAKS_TEMAN) { BP.toast('Paling banyak ' + MAKS_TEMAN + ' teman.'); return; }
    var no = jumlah + 1;
    while (f.querySelector('#tm-' + no)) no++;
    daftar.insertAdjacentHTML('beforeend', barisTeman(no));
    hitungSplit(f);
    var baru = f.querySelector('#tm-' + no);
    if (baru) baru.focus();
  };

  aksi['hapus-teman'] = function (el) {
    var f = el.closest('form');
    if (!f) return;
    if (f.querySelectorAll('[data-teman]').length <= 1) { BP.toast('Split bill butuh minimal satu teman.'); return; }
    el.closest('[data-teman]').remove();
    hitungSplit(f);
  };

  form['split-baru'] = function (f) {
    galat(f, '');
    var h = hitungSplit(f);
    var judul = f.elements.judul.value.trim().slice(0, 60);
    var tanggal = f.elements.tanggal.value;
    if (!judul) return galat(f, 'Isi nama tagihan.', f.elements.judul);
    if (!H.validISO(tanggal)) return galat(f, 'Pilih tanggal yang valid.', f.elements.tanggal);
    if (!h || h.total <= 0) return galat(f, 'Isi subtotal dari struk.', f.elements.subtotal);
    if (h.cara === 'manual' && h.terbagi !== h.total) return galat(f, 'Jumlah semua bagian harus sama dengan total tagihan ' + rp(h.total) + '.', f.elements.bagianSaya);
    var dompetId = BP.dompetDariForm(f, 'dompet');
    if (h.bagianSaya > 0 && !dompetId) return galat(f, 'Pilih dompet yang membayar bagianmu.', f.elements.dompet);
    var namaInput = f.querySelectorAll('[data-teman] input[name="namaTeman"]');
    var teman = [];
    namaInput.forEach(function (inp, i) {
      teman.push({ id: BP.uid(), nama: inp.value.trim().slice(0, 40) || inp.getAttribute('placeholder'), bagian: h.bagianTeman[i] || 0, lunas: false, tanggalLunas: null });
    });
    var b = {
      id: BP.uid(), judul: judul, tanggal: tanggal, subtotal: BP.nilaiUang(f.elements.subtotal), pajak: BP.nilaiUang(f.elements.pajak), layanan: BP.nilaiUang(f.elements.layanan),
      total: h.total, cara: h.cara, bagianSaya: h.bagianSaya, kategori: f.elements.kategori.value, trxId: null, teman: teman
    };
    if (b.bagianSaya > 0) {
      var t = { id: BP.uid(), jenis: 'keluar', nominal: b.bagianSaya, kategori: b.kategori, tanggal: tanggal, catatan: judul, sumber: 'split', jadwalId: null, splitId: b.id, zakatId: null, dompetId: dompetId, dibuat: Date.now() };
      d().transaksi.push(t);
      b.trxId = t.id;
    }
    d().splitBill.push(b);
    BP.simpan();
    BP.toast(b.trxId ? 'Split bill tersimpan. Bagianmu ' + rp(b.bagianSaya) + ' dicatat sebagai pengeluaran.' : 'Split bill tersimpan', 'centang');
    BP.ganti('#/split-bill/detail?id=' + encodeURIComponent(b.id));
  };

  hal['split-bill/detail'] = function (q) {
    var b = d().splitBill.filter(function (x) { return x.id === q.id; })[0];
    if (!b) return ui.tidakDitemukan('Split bill tidak ditemukan', 'Mungkin sudah dihapus.', '#/split-bill', 'Ke Split bill', 'lainnya m-split');
    var dibayar = b.teman.reduce(function (a, t) { return a + (t.lunas ? t.bagian : 0); }, 0);
    var sisa = piutangBill(b), n = b.teman.length + 1, tx = BP.cariTrx(b.trxId);
    var html = '<div class="tumpuk-16 sempit">' +
      '<div class="kartu tumpuk-8"><span class="label redup">Total tagihan · ' + H.formatTanggal(b.tanggal, 'sedang') + '</span>' + ui.besar(rp(b.total)) +
        '<span class="kecil redup">' + (b.cara === 'rata' ? rp(H.bagiRata(b.total, n).perOrang) + ' per orang · ' : '') + n + ' orang · ' + (b.cara === 'rata' ? 'Bagi rata' : 'Atur per orang') + '</span>' +
        '<div class="kisi-2" style="margin-top:8px"><div class="tumpuk-4"><span class="label redup">Sudah dibayar teman</span><strong class="angka primer">' + rp(dibayar) + '</strong></div>' +
        '<div class="tumpuk-4"><span class="label redup">Piutang tersisa</span><strong class="angka emas">' + rp(sisa) + '</strong></div></div></div>' +
      '<section class="tumpuk-8"><div class="judul-bagian"><h2>Pembagian</h2></div><div class="kartu-daftar">' +
        '<div class="baris-teman"><span class="ikon-bulat avatar-kecil" aria-hidden="true">' + esc((d().profil.nama || 'K').charAt(0).toUpperCase()) + '</span><div class="teks"><strong>Kamu</strong><span class="ket">' + ketBagianku(b) + '</span></div>' +
          '<strong class="angka">' + rp(b.bagianSaya) + '</strong></div>' +
        b.teman.map(function (t) {
          if (!t.bagian) {
            return '<div class="baris-teman"><span class="ikon-bulat avatar-kecil netral" aria-hidden="true">' + esc(t.nama.charAt(0).toUpperCase()) + '</span>' +
              '<div class="teks"><strong>' + esc(t.nama) + '</strong><span class="ket">Tidak ikut membayar</span></div><strong class="angka">' + rp(0) + '</strong></div>';
          }
          return '<div class="baris-teman"><span class="ikon-bulat avatar-kecil ' + (t.lunas ? '' : 'emas') + '" aria-hidden="true">' + esc(t.nama.charAt(0).toUpperCase()) + '</span>' +
            '<div class="teks"><strong>' + esc(t.nama) + '</strong><span class="ket">' + (t.lunas ? 'Lunas' + (t.tanggalLunas ? ' ' + H.formatTanggal(t.tanggalLunas, 'pendek') : '') : 'Belum membayar') + ' · <span class="angka">' + rp(t.bagian) + '</span></span></div>' +
            '<button type="button" class="tombol tombol-kecil ' + (t.lunas ? 'tombol-garis' : 'tombol-primer') + '" data-aksi="lunas" data-bill="' + esc(b.id) + '" data-id="' + esc(t.id) + '" aria-label="' + (t.lunas ? 'Batalkan lunas ' : 'Tandai lunas ') + esc(t.nama) + '">' + (t.lunas ? 'Batalkan' : 'Tandai lunas') + '</button></div>';
        }).join('') + '</div></section>' +
      ui.kotakInfo((tx ? 'Bagianmu sudah masuk <a href="#/catat?id=' + encodeURIComponent(tx.id) + '">catatan pengeluaran</a> (' + esc(tx.kategori) + (tx.nominal !== b.bagianSaya ? ', diubah menjadi ' + rp(tx.nominal) : '') + '). ' : '') + 'Bagian teman tercatat sebagai piutang sampai ditandai lunas.') +
      '<button type="button" class="tombol tombol-garis tombol-penuh" data-aksi="bagikan-split" data-id="' + esc(b.id) + '">' + ikon('unggah', 18) + 'Bagikan rincian ke teman</button>' +
      '<p class="kecil redup tengah">Premium: status lunas tersinkron otomatis.</p>' +
      '<button type="button" class="tombol tombol-bahaya tombol-penuh" data-aksi="hapus-split" data-id="' + esc(b.id) + '">' + ikon('sampah', 18) + 'Hapus split bill</button></div>';
    return { judul: b.judul, kembali: '#/split-bill', nav: 'lainnya m-split', html: html };
  };

  aksi.lunas = function (el) {
    var b = d().splitBill.filter(function (x) { return x.id === el.getAttribute('data-bill'); })[0];
    var t = b && b.teman.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    if (!t) return;
    t.lunas = !t.lunas;
    t.tanggalLunas = t.lunas ? BP.hariIni() : null;
    BP.simpan();
    BP.toast(t.lunas ? t.nama + ' lunas' : 'Status lunas ' + t.nama + ' dibatalkan', t.lunas ? 'centang' : '');
    BP.renderUlang();
  };

  aksi['bagikan-split'] = function (el) {
    var b = d().splitBill.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    if (!b) return;
    var namaSaya = d().profil.nama || 'Saya';
    var teks = 'Split bill: ' + b.judul + ' (' + H.formatTanggal(b.tanggal, 'sedang') + ')\n' +
      'Total ' + rp(b.total) + ' untuk ' + (b.teman.length + 1) + ' orang\n' +
      '- ' + namaSaya + ': ' + rp(b.bagianSaya) + '\n' +
      b.teman.map(function (t) { return '- ' + t.nama + ': ' + rp(t.bagian) + (t.lunas ? ' (lunas)' : ''); }).join('\n') +
      '\nDicatat dengan Budget+';
    function salin() {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(teks).then(function () { BP.toast('Rincian disalin. Tempel di chat ke temanmu.', 'centang'); }, function () { tampilkanTeks(teks); });
        return;
      }
      tampilkanTeks(teks);
    }
    if (navigator.share && !window.BP_PRATINJAU) {
      // Bila dibatalkan pengguna, diam saja. Bila browser menolak, tampilkan cara lain.
      navigator.share({ title: 'Split bill ' + b.judul, text: teks }).catch(function (e) { if (!e || e.name !== 'AbortError') salin(); });
      return;
    }
    salin();
  };

  function tampilkanTeks(teks) {
    BP.tanya({ judul: 'Salin rincian ini', isi: '<textarea class="isian" rows="7" readonly style="width:100%;font-size:13px">' + esc(teks) + '</textarea>', ya: 'Selesai', tidak: 'Tutup' });
  }

  aksi['hapus-split'] = function (el) {
    var id = el.getAttribute('data-id');
    var b = d().splitBill.filter(function (x) { return x.id === id; })[0];
    if (!b) return;
    BP.tanya({ judul: 'Hapus split bill ini?', isi: esc(b.judul) + ', ' + rp(b.total) + '.' + (b.trxId ? ' Catatan pengeluaran bagianmu (' + rp(b.bagianSaya) + ') juga dihapus.' : ''), ya: 'Hapus', bahaya: true }).then(function (ok) {
      if (!ok) return;
      if (b.trxId) BP.hapusTrx(b.trxId);
      d().splitBill = d().splitBill.filter(function (x) { return x.id !== id; });
      BP.simpan();
      BP.toast('Split bill dihapus');
      BP.kembali('#/split-bill');
    });
  };

  /* ================= E-03 · Tabungan bersama (Premium) ================= */

  hal['tabungan-bersama'] = function () {
    // Tanggal contoh dihitung mundur dari hari ini, supaya tidak pernah tertulis tanggal yang belum terjadi.
    var anggota = [['Kamu', 'K', 2, 1500000], ['Teman A', 'A', 5, 1000000], ['Teman B', 'B', 9, 1000000], ['Teman C', 'C', 16, 500000]];
    var html = '<div class="tumpuk-16 sempit">' +
      ui.kotakInfo('Tabungan bersama adalah fitur Premium. Di versi prototipe ini, layar di bawah hanya contoh tampilan.', 'emas', 'mahkota') +
      '<div class="kartu tumpuk-8 contoh-tampilan" aria-label="Contoh tampilan tabungan bersama">' +
        '<div class="baris-antara"><strong>Liburan Kelompok 6</strong>' + ui.pil('Premium', 'emas') + '</div>' +
        '<span class="kecil redup">4 anggota · target ' + rp(10000000) + '</span>' +
        ui.besar(rp(4000000)) + '<span class="kecil redup">terkumpul dari setoran semua anggota</span>' +
        ui.progres(0.4, '', 'Contoh progres 40%') +
        '<div class="baris-antara kecil"><span>40% dari target</span><span class="redup">Kurang ' + rp(6000000) + '</span></div></div>' +
      '<section class="tumpuk-8"><div class="judul-bagian"><h2>Kontribusi anggota</h2><span class="kecil redup">Contoh</span></div><div class="kartu-daftar">' + anggota.map(function (a) {
        return '<div class="baris-teman"><span class="ikon-bulat avatar-kecil" aria-hidden="true">' + a[1] + '</span><div class="teks"><strong>' + a[0] + '</strong><span class="ket">Setoran terakhir ' + H.formatTanggal(H.tambahHari(BP.hariIni(), -a[2]), 'pendek') + '</span></div><strong class="angka">' + rp(a[3]) + '</strong></div>';
      }).join('') + '</div></section>' +
      '<p class="kecil redup">Tiap anggota mencatat setorannya sendiri; dana tetap di rekening masing-masing. Anggota yang diundang juga perlu berlangganan Premium.</p>' +
      '<a class="tombol tombol-emas tombol-penuh" href="#/premium">' + ikon('mahkota', 20) + 'Lihat Budget+ Premium</a></div>';
    return { judul: 'Tabungan bersama', kembali: '#/lainnya', nav: 'lainnya', html: html };
  };
})();
