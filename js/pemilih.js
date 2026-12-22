/*
 * Budget+ · pemilih kategori, tanggal, dan bulan
 * Pengganti daftar dan kalender bawaan HP supaya tampilannya sama dengan bagian lain aplikasi.
 * Nilainya tetap disimpan di isian asli (<select> atau <input type="date">) yang disembunyikan, jadi formulir
 * membaca, memeriksa, dan mengubahnya seperti isian biasa. Polanya sama dengan ui.pilihDompet di app.js:
 * kartu dengan tombol transparan di atasnya, mengetuknya membuka lembar, tombol kembali HP hanya menutup lembar.
 */
(function () {
  'use strict';

  var BP = window.BP, H = BP.H, ikon = BP.ikon, ui = BP.ui, esc = BP.esc;
  // Baris kalender dimulai hari Minggu dan Minggu berwarna merah, seperti kalender di Indonesia.
  var NAMA_HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  function selisihBulan(dari, ke) {
    return (Number(ke.slice(0, 4)) - Number(dari.slice(0, 4))) * 12 + Number(ke.slice(5, 7)) - Number(dari.slice(5, 7));
  }
  function jarakBulan(bulan) {
    var n = selisihBulan(BP.bulanIni(), bulan), t = Math.floor(n / 12), b = n % 12;
    if (n < 0) return 'sudah lewat';
    if (!n) return 'bulan ini';
    return (t ? t + ' tahun' : '') + (t && b ? ' ' : '') + (b ? b + ' bulan' : '') + ' lagi';
  }
  function jarakHari(tanggal) {
    var n = H.selisihHari(BP.hariIni(), tanggal);
    return n === 0 ? 'Hari ini' : n === -1 ? 'Kemarin' : n === 1 ? 'Besok' : '';
  }

  /* ================= Isian di formulir ================= */

  // Yang tampil di isian: ikon, teks, dan keterangan kecil di kanan (hilang bila kolomnya sempit).
  var TAMPIL = {
    kategori: function (el) { return { ikon: BP.ikonKategori(el.value, el.jenis), teks: el.value }; },
    hari: function (el) { return { ikon: 'kalender', teks: 'Tanggal ' + el.value }; },
    bulan: function (el) { return { ikon: 'kalender', teks: H.namaBulan(el.value), sisi: jarakBulan(el.value) }; },
    tanggal: function (el, ringkas) {
      if (!H.validISO(el.value)) return { ikon: 'kalender', teks: 'Pilih tanggal' };
      var dekat = jarakHari(el.value);
      return ringkas ? { ikon: 'kalender', teks: dekat || H.formatTanggal(el.value, 'sedang') }
        : { ikon: 'kalender', teks: H.formatTanggal(el.value, 'sedang'), sisi: dekat || H.formatTanggal(el.value, 'panjang').split(',')[0] };
    }
  };
  function isiTampil(jenis, el, id, ringkas) {
    var t = TAMPIL[jenis](el, ringkas);
    return ikon(t.ikon, 18) + '<span class="nilai" id="' + id + '-nilai">' + esc(t.teks) + '</span>' + (t.sisi ? '<span class="sisi">' + esc(t.sisi) + '</span>' : '');
  }

  // o: { label, nama, nilai, ganti, judul, ringkas, idKolom, sembunyi }. ringkas: setinggi isian di Catat, labelnya hanya untuk pembaca layar.
  function isian(o, jenis, asli) {
    var id = 'pilih-' + o.nama;
    var kartu = '<div class="pilih' + (o.ringkas ? ' ringkas' : '') + '" data-pilih="' + jenis + '">' +
      '<span class="isi-pilih">' + isiTampil(jenis, { value: o.nilai, jenis: o.jenis }, id, o.ringkas) + '</span>' + ikon('bawah', 18) +
      asli(' class="pilih-asli" name="' + o.nama + '" id="' + id + '" tabindex="-1" aria-hidden="true"' + (o.ganti ? ' data-ganti="' + o.ganti + '"' : '') + (o.judul ? ' data-judul="' + esc(o.judul) + '"' : '')) +
      '<button type="button" class="pilih-tombol" data-aksi="buka-pemilih" data-untuk="' + id + '" aria-haspopup="dialog" aria-labelledby="' + id + '-label ' + id + '-nilai"></button></div>';
    if (o.ringkas) return '<span class="sr" id="' + id + '-label">' + esc(o.label) + '</span>' + kartu;
    return '<div class="kolom"' + (o.idKolom ? ' id="' + o.idKolom + '"' : '') + (o.sembunyi ? ' hidden' : '') + '><span id="' + id + '-label">' + esc(o.label) + '</span>' + kartu + '</div>';
  }
  function pilihan(nilai, teks, terpilih) { return '<option value="' + esc(nilai) + '"' + (terpilih ? ' selected' : '') + '>' + esc(teks) + '</option>'; }

  function opsiKategori(jenis, terpilih) {
    return BP.kategori(jenis).map(function (k) { return pilihan(k.nama, k.nama, k.nama === terpilih); }).join('');
  }
  // o.jenis: 'keluar' atau 'masuk'.
  ui.isianKategori = function (o) {
    var ada = BP.kategori(o.jenis).some(function (k) { return k.nama === o.nilai; });
    var nilai = ada ? o.nilai : BP.kategori(o.jenis)[0].nama;
    return isian(Object.assign({}, o, { nilai: nilai }), 'kategori', function (atr) { return '<select' + atr + ' data-jenis="' + o.jenis + '">' + opsiKategori(o.jenis, nilai) + '</select>'; });
  };
  // Jenis transaksinya berganti: kategori yang sama dipertahankan bila ada, kalau tidak pakai kategori pertama.
  BP.gantiJenisKategori = function (sel, jenis) {
    sel.innerHTML = opsiKategori(jenis, sel.value);
    sel.setAttribute('data-jenis', jenis);
    BP.segarkanPilih(sel);
  };
  // Tanggal yang berulang tiap bulan. o.maks: 31 atau 28. o.ket: penjelasan di bawah pilihannya.
  ui.isianHari = function (o) {
    return isian(o, 'hari', function (atr) {
      var s = '';
      for (var i = 1; i <= o.maks; i++) s += pilihan(i, 'Tanggal ' + i, i === o.nilai);
      return '<select' + atr + (o.ket ? ' data-ket="' + esc(o.ket) + '"' : '') + '>' + s + '</select>';
    });
  };
  // Bulan dan tahun, mulai bulan ini sampai o.jumlah bulan ke depan. Nilai lama yang sudah lewat tetap tersimpan.
  ui.isianBulan = function (o) {
    return isian(o, 'bulan', function (atr) {
      var mulai = BP.bulanIni(), s = o.nilai < mulai ? pilihan(o.nilai, H.namaBulan(o.nilai), true) : '';
      for (var i = 0; i < o.jumlah; i++) {
        var b = H.tambahBulan(mulai, i);
        s += pilihan(b, H.namaBulan(b), b === o.nilai);
      }
      return '<select' + atr + '>' + s + '</select>';
    });
  };
  // o.maks: tanggal terakhir yang boleh dipilih. o.depan: pilihan cepatnya "awal bulan depan", bukan "Kemarin".
  ui.isianTanggal = function (o) {
    return isian(o, 'tanggal', function (atr) {
      return '<input type="date"' + atr + ' value="' + o.nilai + '"' + (o.maks ? ' max="' + o.maks + '"' : '') + (o.depan ? ' data-depan' : '') + '>';
    });
  };

  // Menyegarkan tampilan isian setelah nilai aslinya berubah.
  BP.segarkanPilih = function (el) {
    var wadah = el.closest && el.closest('[data-pilih]');
    if (!wadah) return;
    wadah.querySelector('.isi-pilih').innerHTML = isiTampil(wadah.getAttribute('data-pilih'), { value: el.value, jenis: el.getAttribute('data-jenis') }, el.id, wadah.classList.contains('ringkas'));
  };

  /* ================= Lembar pilihan ================= */

  var JUDUL = { kategori: 'Pilih kategori', hari: 'Tanggal berapa tiap bulan?', bulan: 'Pilih bulan', tanggal: 'Pilih tanggal' };

  BP.aksi['buka-pemilih'] = function (el) {
    var asli = document.getElementById(el.getAttribute('data-untuk'));
    var wadah = asli && asli.closest('[data-pilih]');
    if (!wadah) return;
    var jenis = wadah.getAttribute('data-pilih');
    BP.lembar({
      isi: '<div class="kepala-lembar"><h2 id="judulDialog">' + esc(asli.getAttribute('data-judul') || JUDUL[jenis]) + '</h2>' +
        '<button type="button" class="tombol-ikon" data-aksi="tutup-lembar" aria-label="Tutup">' + ikon('tutup', 20) + '</button></div><div class="isi-pemilih"></div>',
      setelah: function (dlg) {
        dlg.classList.add('lembar-pilih');
        PASANG[jenis](dlg.querySelector('.isi-pemilih'), asli);
      }
    });
  };
  // Nilai dipilih: simpan ke isian aslinya, tandai pilihannya sebentar supaya terlihat, lalu tutup lembar.
  function ambil(wadah, asli, nilai) {
    Array.prototype.forEach.call(wadah.querySelectorAll('[aria-pressed]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-nilai') === nilai)); });
    if (asli.value !== nilai) {
      asli.value = nilai;
      asli.dispatchEvent(new Event('input', { bubbles: true }));
      asli.dispatchEvent(new Event('change', { bubbles: true }));
    }
    BP.tutupLembarSebentar();
  }
  function saatKlik(wadah, fn) {
    wadah.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button');
      if (b && wadah.contains(b) && b.getAttribute('aria-disabled') !== 'true') fn(b);
    });
  }
  // Tombol panah berpindah di dalam kisi (kolom = jumlah tombol per baris).
  var ARAH = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function panahKisi(wadah, kolom) {
    wadah.addEventListener('keydown', function (e) {
      var a = ARAH[e.key], semua = Array.prototype.slice.call(wadah.querySelectorAll('[data-kisi] button'));
      var i = semua.indexOf(document.activeElement);
      if (!a || i < 0) return;
      e.preventDefault();
      var tuju = semua[i + a[0] + a[1] * kolom];
      if (tuju && !tuju.disabled) tuju.focus();
    });
  }

  var PASANG = {};

  PASANG.kategori = function (wadah, asli) {
    var jenis = asli.getAttribute('data-jenis');
    wadah.innerHTML = '<div class="kisi-kategori" data-kisi>' + BP.kategori(jenis).map(function (k) {
      var kini = k.nama === asli.value;
      return '<button type="button" class="ubin-kategori" data-nilai="' + esc(k.nama) + '" aria-pressed="' + kini + '"' + (kini ? ' data-fokus' : '') + '>' +
        '<span class="ikon-kotak">' + ikon(k.ikon, 24) + '</span><span>' + esc(k.nama) + '</span></button>';
    }).join('') + '</div>';
    saatKlik(wadah, function (b) { ambil(wadah, asli, b.getAttribute('data-nilai')); });
    panahKisi(wadah, 4);
  };

  PASANG.hari = function (wadah, asli) {
    var ket = asli.getAttribute('data-ket');
    wadah.innerHTML = '<div class="kisi-hari" data-kisi>' + Array.prototype.map.call(asli.options, function (op) {
      var kini = op.value === asli.value;
      return '<button type="button" class="hari" data-nilai="' + op.value + '" aria-label="' + esc(op.textContent) + '" aria-pressed="' + kini + '"' + (kini ? ' data-fokus' : '') + '>' + op.value + '</button>';
    }).join('') + '</div>' + (ket ? '<p class="bantuan">' + esc(ket) + '</p>' : '');
    saatKlik(wadah, function (b) { ambil(wadah, asli, b.getAttribute('data-nilai')); });
    panahKisi(wadah, 7);
  };

  PASANG.bulan = function (wadah, asli) {
    var kini = BP.bulanIni(), op = asli.options;
    var cepat = [[6, '6 bulan lagi'], [12, '1 tahun lagi'], [24, '2 tahun lagi']].map(function (c) { return [H.tambahBulan(kini, c[0]), c[1]]; });
    kalender(wadah, asli, {
      hanyaBulan: true, min: kini, maks: op[op.length - 1].value, nilai: asli.value < kini ? '' : asli.value, buka: asli.value < kini ? kini : asli.value, cepat: cepat
    });
  };

  PASANG.tanggal = function (wadah, asli) {
    var kini = BP.hariIni(), nilai = H.validISO(asli.value) ? asli.value : '';
    var maks = asli.max || (Number(kini.slice(0, 4)) + 20) + '-12-31';
    var depan = H.tambahBulan(kini.slice(0, 7), 1) + '-01';
    var cepat = [[kini, 'Hari ini'], asli.hasAttribute('data-depan') ? [depan, H.formatTanggal(depan, 'penuh')] : [H.tambahHari(kini, -1), 'Kemarin']];
    kalender(wadah, asli, { min: '2000-01-01', maks: maks, nilai: nilai, buka: nilai && nilai <= maks ? nilai : kini, cepat: cepat });
  };

  // Rentang bulan Hijriah di bawah nama bulan, berguna untuk haul dan zakat.
  function rentangHijriah(bulan) {
    var a = H.hijriah(bulan + '-01'), z = H.hijriah(bulan + '-' + H.jumlahHariBulan(bulan)), N = H.BULAN_HIJRIAH;
    return (a.m === z.m ? '' : N[a.m - 1] + (a.y === z.y ? '' : ' ' + a.y) + '–') + N[z.m - 1] + ' ' + z.y + ' H';
  }

  // Kalender sebulan. Judulnya bisa diketuk untuk melompat ke bulan atau tahun lain.
  // o: { min, maks, nilai, buka, cepat: [[nilai, teks]], hanyaBulan }. hanyaBulan: yang dipilih bulannya, tanpa kisi tanggal.
  function kalender(wadah, asli, o) {
    var bulan = o.buka.slice(0, 7), pilihBulan = !!o.hanyaBulan;
    var awal = o.min.slice(0, 7), akhir = o.maks.slice(0, 7);
    wadah.innerHTML = '<div class="kepala-kalender">' +
      '<button type="button" class="tombol-ikon" data-geser="-1">' + ikon('kiri', 20) + '</button>' +
      (o.hanyaBulan ? '<strong class="judul-kalender" aria-live="polite"></strong>' : '<button type="button" class="judul-kalender" data-judul></button>') +
      '<button type="button" class="tombol-ikon" data-geser="1">' + ikon('kanan', 20) + '</button></div>' +
      '<div class="badan-kalender"></div>' +
      '<div class="pilihan-cepat">' + o.cepat.filter(function (c) { return c[0] >= (o.hanyaBulan ? awal : o.min) && c[0] <= (o.hanyaBulan ? akhir : o.maks); }).map(function (c) {
        return '<button type="button" class="cip" data-nilai="' + c[0] + '">' + esc(c[1]) + '</button>';
      }).join('') + '</div>';
    var judul = wadah.querySelector('.judul-kalender'), badan = wadah.querySelector('.badan-kalender');

    function kisiTanggal(fokus) {
      var kini = BP.hariIni(), n = H.jumlahHariBulan(bulan), mulai = new Date(bulan + '-01T00:00:00Z').getUTCDay(), s = '', i, t;
      // Satu tanggal bisa dituju Tab; tanggal lain dituju dengan tombol panah.
      var pusat = fokus || (o.nilai.slice(0, 7) === bulan ? o.nilai : kini.slice(0, 7) === bulan ? kini : bulan + '-01');
      if (pusat > o.maks) pusat = o.maks;
      if (pusat < o.min) pusat = o.min;
      for (i = 1; i <= n; i++) {
        t = H.tanggalDalamBulan(bulan, i);
        s += '<button type="button" class="hari' + ((mulai + i - 1) % 7 === 0 ? ' minggu' : '') + '" data-nilai="' + t + '" aria-label="' + H.HARI[(mulai + i - 1) % 7] + ', ' + H.formatTanggal(t, 'penuh') + (t === kini ? ', hari ini' : '') + '"' +
          ' aria-pressed="' + (t === o.nilai) + '"' + (t === kini ? ' aria-current="date"' : '') + (t < o.min || t > o.maks ? ' disabled' : '') + (t === pusat ? ' data-fokus' : ' tabindex="-1"') + (i === 1 ? ' style="grid-column-start:' + (mulai + 1) + '"' : '') + '>' + i + '</button>';
      }
      return '<div class="kisi-hari nama-hari" aria-hidden="true">' + NAMA_HARI.map(function (h, j) { return '<span' + (j ? '' : ' class="minggu"') + '>' + h + '</span>'; }).join('') + '</div>' +
        '<div class="kisi-hari" data-kisi role="group" aria-label="' + H.namaBulan(bulan) + '">' + s + '</div>';
    }
    function kisiBulan() {
      var tahun = bulan.slice(0, 4), kini = BP.bulanIni(), dipilih = o.hanyaBulan ? o.nilai : bulan;
      return '<div class="kisi-bulan" data-kisi role="group" aria-label="' + tahun + '">' + H.BULAN.map(function (nama, i) {
        var b = tahun + '-' + (i < 9 ? '0' : '') + (i + 1);
        return '<button type="button" class="hari" data-nilai="' + b + '" aria-label="' + nama + ' ' + tahun + '" aria-pressed="' + (b === dipilih) + '"' + (b === kini ? ' aria-current="date"' : '') +
          (b < awal || b > akhir ? ' disabled' : '') + (b === dipilih ? ' data-fokus' : '') + '>' + nama + '</button>';
      }).join('') + '</div>';
    }
    function geser(arah) { return H.tambahBulan(bulan, arah * (pilihBulan ? 12 : 1)); }
    function boleh(arah) {
      var t = geser(arah);
      return pilihBulan ? t.slice(0, 4) >= awal.slice(0, 4) && t.slice(0, 4) <= akhir.slice(0, 4) : t >= awal && t <= akhir;
    }
    function gambar(arah, fokus) {
      var teks = pilihBulan ? bulan.slice(0, 4) : H.namaBulan(bulan);
      if (o.hanyaBulan) judul.textContent = teks;
      else {
        judul.innerHTML = '<strong>' + teks + ikon('bawah', 16) + '</strong><span class="kecil redup">' + (pilihBulan ? 'Pilih bulannya' : rentangHijriah(bulan)) + '</span>';
        judul.setAttribute('aria-expanded', String(pilihBulan));
        judul.setAttribute('aria-label', teks + (pilihBulan ? '. Kembali ke tanggal' : '. Pilih bulan atau tahun lain'));
      }
      Array.prototype.forEach.call(wadah.querySelectorAll('[data-geser]'), function (b) {
        var a = Number(b.getAttribute('data-geser'));
        b.setAttribute('aria-disabled', String(!boleh(a)));
        b.setAttribute('aria-label', (pilihBulan ? 'Tahun ' : 'Bulan ') + (a < 0 ? 'sebelumnya' : 'berikutnya'));
      });
      badan.innerHTML = pilihBulan ? kisiBulan() : kisiTanggal(fokus);
      if (arah && !BP.kurangiGerak()) badan.lastChild.classList.add(arah > 0 ? 'maju' : 'mundur');
      if (fokus) badan.querySelector('[data-fokus]').focus();
    }
    function pindah(arah) {
      if (!boleh(arah)) return;
      var t = geser(arah);
      bulan = t < awal ? awal : t > akhir ? akhir : t;
      gambar(arah);
    }

    saatKlik(wadah, function (b) {
      if (b.hasAttribute('data-geser')) { pindah(Number(b.getAttribute('data-geser'))); return; }
      if (b.hasAttribute('data-judul')) { pilihBulan = !pilihBulan; gambar(); return; }
      var nilai = b.getAttribute('data-nilai');
      if (pilihBulan && !o.hanyaBulan && nilai.length === 7) {
        bulan = nilai;
        pilihBulan = false;
        gambar(0, badan.contains(document.activeElement) ? (nilai === awal ? o.min : nilai + '-01') : null);
        return;
      }
      ambil(wadah, asli, nilai);
    });
    // Panah berpindah sehari atau seminggu dan boleh melewati batas bulan. Page Up dan Page Down berpindah sebulan.
    if (o.hanyaBulan) panahKisi(wadah, 3);
    else wadah.addEventListener('keydown', function (e) {
      var kini = document.activeElement && badan.contains(document.activeElement) ? document.activeElement.getAttribute('data-nilai') : '';
      var a = ARAH[e.key], hal = e.key === 'PageUp' ? -1 : e.key === 'PageDown' ? 1 : 0;
      if (!kini || kini.length !== 10 || (!a && !hal)) return;
      e.preventDefault();
      var t = a ? H.tambahHari(kini, a[0] + a[1] * 7) : H.tanggalDalamBulan(H.tambahBulan(kini.slice(0, 7), hal), Number(kini.slice(8)));
      if (t < o.min || t > o.maks) return;
      var pindahBulan = t.slice(0, 7) !== bulan;
      bulan = t.slice(0, 7);
      gambar(pindahBulan ? (t > kini ? 1 : -1) : 0, t);
    });
    // Geser ke samping di HP: bulan (atau tahun) berikutnya.
    var x0 = null, y0 = 0;
    badan.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
    badan.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) pindah(dx < 0 ? 1 : -1);
    }, { passive: true });

    gambar();
  }
})();
