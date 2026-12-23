/*
 * Uji fungsi rumus Budget+ terhadap contoh di Kartu Logika Figma.
 * Jalankan: node uji/uji-hitung.js
 */
'use strict';
require('../js/parameter.js');
require('../js/hitung.js');
const H = globalThis.BP_HITUNG;
let lulus = 0, gagal = 0;
function cek(nama, dapat, harap) {
  const ok = JSON.stringify(dapat) === JSON.stringify(harap);
  if (ok) { lulus++; } else { gagal++; console.log('GAGAL  ' + nama + '\n  dapat: ' + JSON.stringify(dapat) + '\n  harap: ' + JSON.stringify(harap)); }
}

// Angka dan rupiah
cek('format rupiah', H.formatRupiah(8000000), 'Rp8.000.000');
cek('format rupiah negatif', H.formatRupiah(-35000), '−Rp35.000');
cek('format rupiah plus', H.formatRupiah(8000000, true), '+Rp8.000.000');
cek('parse angka berformat', H.parseAngka('Rp8.000.000'), 8000000);
cek('parse angka kosong', H.parseAngka(''), 0);
cek('parse angka nol di depan', H.parseAngka('000123'), 123);
cek('parse angka huruf', H.parseAngka('12abc34'), 1234);
cek('parse angka maksimal 12 digit', H.parseAngka('12345678901234'), 123456789012);
cek('tempel nominal dengan sen gaya Indonesia', H.parseAngka('Rp50.000,00'), 50000);
cek('tempel nominal dengan sen gaya Inggris', [H.parseAngka('50,000.00'), H.parseAngka('50000.00')], [50000, 50000]);
cek('tempel nominal dengan koma dan strip', H.parseAngka('Rp 50.000,-'), 50000);
cek('tempel nominal bersatuan', ['1,5 jt', '750rb', 'Rp 1.250 ribu', '2 juta'].map(H.parseAngka), [1500000, 750000, 1250000, 2000000]);
cek('hapus satu angka dari 1.000 menjadi 100', H.parseAngka('1.00'), 100);
cek('ketik satu angka lagi di 1.000', H.parseAngka('1.0005'), 10005);
cek('parse desimal koma', H.parseDesimal('6,5'), 6.5);
cek('parse desimal titik', H.parseDesimal('6.5'), 6.5);
cek('format persen', H.formatPersen(0.56875), '57%');
cek('format persen 1 desimal', H.formatPersen(0.4313, 1), '43,1%');
cek('99,6% dari target tidak tampil 100%', H.formatPersenBatas(0.996), '99,6%');
cek('99,99% dari target tidak tampil 100%', H.formatPersenBatas(0.9999), '99,9%');
cek('tepat target tampil 100%', H.formatPersenBatas(1), '100%');
cek('persen biasa tetap bulat', H.formatPersenBatas(0.568), '57%');
cek('9,6% dengan batas 10% tidak tampil 10%', H.formatPersenBatas(0.096, 0.1), '9,6%');
cek('30,2% dengan batas 30% tidak tampil 30%', H.formatPersenBatas(0.302, 0.3), '30,2%');
cek('format ringkas', H.formatRingkas(316800000), 'Rp316,8 jt');
cek('format ringkas naik satuan', [999, 999949, 999950, 999960000].map(H.formatRingkas), ['Rp999', 'Rp999,9 rb', 'Rp1 jt', 'Rp1 M']);
cek('format ringkas negatif', H.formatRingkas(-2500000), '−Rp2,5 jt');

// Tanggal
cek('tanggal panjang', H.formatTanggal('2026-12-25', 'panjang'), 'Jumat, 25 Des 2026');
cek('tambah hari', H.tambahHari('2026-12-25', 15), '2027-01-09');
cek('selisih hari', H.selisihHari('2026-12-25', '2027-01-09'), 15);
cek('tanggal 31 di Februari', H.tanggalDalamBulan('2027-02', 31), '2027-02-28');
cek('tambah bulan lintas tahun', H.tambahBulan('2026-12', 1), '2027-01');

// Hijriah (Umm al-Qura)
cek('dukungan Umm al-Qura', H.dukungUmmAlQura(), true);
cek('1 Syakban 1447 = 20 Jan 2026', H.formatHijriah('2026-01-20'), '1 Syakban 1447 H');
cek('1 Rajab 1448 = 10 Des 2026', H.formatHijriah('2026-12-10'), '1 Rajab 1448 H');
cek('1 Syakban 1448 = 9 Jan 2027', H.formatHijriah('2027-01-09'), '1 Syakban 1448 H');
cek('1 Ramadan 1448 = 8 Feb 2027', H.formatHijriah('2027-02-08'), '1 Ramadan 1448 H');
cek('1 Syawal 1448 = 9 Mar 2027', H.formatHijriah('2027-03-09'), '1 Syawal 1448 H');
cek('akhir haul dari 20 Jan 2026', H.akhirHaul('2026-01-20'), '2027-01-09');
cek('tabular kira-kira sama (selisih maks 2 hari)', Math.abs(H.hijriahTabular('2027-03-09').d - 1) <= 2 || H.hijriahTabular('2027-03-09').m === 9, true);

// Ringkasan bulanan (Kartu Logika B)
const trx = [
  { jenis: 'masuk', nominal: 8000000, kategori: 'Gaji', tanggal: '2026-12-25' },
  { jenis: 'keluar', nominal: 1820000, kategori: 'Makanan', tanggal: '2026-12-02' },
  { jenis: 'keluar', nominal: 450000, kategori: 'Cicilan', tanggal: '2026-12-18' },
  { jenis: 'keluar', nominal: 650000, kategori: 'Tagihan', tanggal: '2026-12-05' },
  { jenis: 'keluar', nominal: 600000, kategori: 'Transportasi', tanggal: '2026-12-09' },
  { jenis: 'keluar', nominal: 630000, kategori: 'Belanja', tanggal: '2026-12-12' },
  { jenis: 'keluar', nominal: 200000, kategori: 'Zakat & infak', tanggal: '2026-12-26' },
  { jenis: 'keluar', nominal: 200000, kategori: 'Lainnya', tanggal: '2026-12-20' },
  { jenis: 'keluar', nominal: 99000, kategori: 'Makanan', tanggal: '2026-11-30' }
];
const rb = H.ringkasBulan(trx, '2026-12');
cek('ringkasan pemasukan', rb.masuk, 8000000);
cek('ringkasan pengeluaran', rb.keluar, 4550000);
cek('ringkasan selisih', rb.selisih, 3450000);
cek('porsi pengeluaran 57%', H.formatPersen(rb.porsiKeluar), '57%');
cek('porsi makanan 40%', H.formatPersen(rb.kategori[0].porsi), '40%');
cek('saldo tercatat semua bulan', H.saldoTercatat(trx), 8000000 - 4550000 - 99000);

// Arus kas (Kartu Logika C)
const ak = H.arusKas(trx, '2026-12');
cek('konsumsi tanpa cicilan dan zakat', ak.pos[0].nominal, 3900000);
cek('cicilan', ak.pos[1].nominal, 450000);
cek('tabungan = sisa', ak.pos[2].nominal, 3450000);
cek('semua sehat', ak.jumlahMasalah, 0);
const ak2 = H.arusKas([
  { jenis: 'masuk', nominal: 8000000, kategori: 'Gaji', tanggal: '2026-12-01' },
  { jenis: 'keluar', nominal: 6560000, kategori: 'Makanan', tanggal: '2026-12-02' },
  { jenis: 'keluar', nominal: 1040000, kategori: 'Cicilan', tanggal: '2026-12-03' }
], '2026-12');
cek('contoh C-01a konsumsi 82% berlebih', [H.formatPersen(ak2.pos[0].porsi), ak2.pos[0].status], ['82%', 'Berlebih']);
cek('contoh C-01a cicilan 13% sehat', [H.formatPersen(ak2.pos[1].porsi), ak2.pos[1].status], ['13%', 'Sehat']);
cek('contoh C-01a tabungan 5% kurang', [H.formatPersen(ak2.pos[2].porsi), ak2.pos[2].status], ['5%', 'Kurang']);
cek('cicilan tepat 30% masih sehat', H.arusKas([
  { jenis: 'masuk', nominal: 1000000, kategori: 'Gaji', tanggal: '2026-12-01' },
  { jenis: 'keluar', nominal: 300000, kategori: 'Cicilan', tanggal: '2026-12-02' }], '2026-12').pos[1].status, 'Sehat');
cek('tanpa pendapatan', H.arusKas([{ jenis: 'keluar', nominal: 1, kategori: 'Makanan', tanggal: '2026-12-01' }], '2026-12').adaPendapatan, false);

// Alokasi 70/15/10/5
const al = H.alokasi(8000000);
cek('alokasi 8 jt', al.map(x => x.nominal), [5600000, 1200000, 800000, 400000]);
cek('zakat dan infak di pos 5%', [al[3].zakat, al[3].infak], [200000, 200000]);
const al2 = H.alokasi(1000001);
cek('alokasi total tetap sama', al2.reduce((a, x) => a + x.nominal, 0), 1000001);
const al3 = H.alokasi(5000000);
cek('di bawah nisab: pos 5% untuk infak', [al3[3].zakat, al3[3].infak], [0, 250000]);
cek('alokasi persen ubahan', H.alokasi(8000000, { kebutuhan: 0.6, danaDarurat: 0.2, pensiun: 0.15, zakatInfak: 0.05 }).map(x => x.nominal), [4800000, 1600000, 1200000, 400000]);

// Dana darurat
const t = H.targetDanaDarurat(5000000, 'lajang');
cek('target awal lajang 3x', t.awal, 15000000);
cek('target penuh lajang 6x', t.penuh, 30000000);
cek('progres 25%', H.formatPersen(H.progres(3750000, t.awal)), '25%');
cek('tanggungan 6-12x', [H.targetDanaDarurat(5000000, 'tanggungan').awal, H.targetDanaDarurat(5000000, 'tanggungan').penuh], [30000000, 60000000]);
cek('pekerja lepas minimal 6x', [H.targetDanaDarurat(5000000, 'lepas').awal, H.targetDanaDarurat(5000000, 'lepas').penuh], [30000000, null]);
cek('total setoran dikurangi penarikan', H.totalDanaDarurat([{ nominal: 1000000 }, { nominal: 500000, jenis: 'tarik' }]), 500000);
const rata = H.rataPengeluaranBulanan([
  { jenis: 'keluar', nominal: 4000000, tanggal: '2026-10-10' },
  { jenis: 'keluar', nominal: 5000000, tanggal: '2026-11-10' },
  { jenis: 'keluar', nominal: 999, tanggal: '2026-12-01' }
], '2026-12-04');
cek('rata-rata pengeluaran bulan lengkap', rata.nilai, 4500000);
const rataTengah = H.rataPengeluaranBulanan([
  { jenis: 'keluar', nominal: 300000, tanggal: '2026-10-28' },
  { jenis: 'keluar', nominal: 5000000, tanggal: '2026-11-10' }
], '2026-12-04');
cek('bulan pertama yang mulai dicatat di akhir bulan tidak ikut rata-rata', [rataTengah.nilai, rataTengah.bulan, !!rataTengah.perkiraan], [5000000, ['2026-11'], false]);
const rataBaru = H.rataPengeluaranBulanan([
  { jenis: 'keluar', nominal: 900000, tanggal: '2026-11-25' },
  { jenis: 'keluar', nominal: 200000, tanggal: '2026-12-02' }
], '2026-12-04');
cek('belum ada bulan penuh: pakai angka terbesar sebagai perkiraan', [rataBaru.nilai, rataBaru.bulan, rataBaru.perkiraan], [900000, ['2026-11'], true]);

// Zakat penghasilan (Kartu Logika D)
cek('contoh 1: gaji 8 jt wajib, zakat 200 rb', [H.zakatPenghasilanBulan(8000000).wajib, H.zakatPenghasilanBulan(8000000).zakat], [true, 200000]);
cek('tepat nisab bulanan wajib', H.zakatPenghasilanBulan(7640144).zakat, 191004);
cek('di bawah nisab bulanan', H.zakatPenghasilanBulan(7640143).wajib, false);
cek('contoh 2: 6 jt x 12 belum wajib', H.zakatPenghasilanTahun(72000000, 0).wajib, false);
const zt = H.zakatPenghasilanTahun(96000000, 0);
cek('tahunan 96 jt wajib 2,4 jt', [zt.wajib, zt.zakatSetahun, zt.kekurangan], [true, 2400000, 2400000]);
cek('tahunan dikurangi yang sudah dibayar', H.zakatPenghasilanTahun(96000000, 2400000).kekurangan, 0);

cek('nisab bulanan memakai total sebulan, bukan satu pemasukan', H.alokasi(4000000, null, 8000000)[3].zakat, 100000);
cek('satu pemasukan kecil di bulan kecil belum wajib', [H.alokasi(4000000)[3].zakat, H.alokasi(4000000)[3].wajibZakat], [0, false]);
const posKecil = H.alokasi(10000000, { kebutuhan: 0.8, danaDarurat: 0.15, pensiun: 0.04, zakatInfak: 0.01 })[3];
cek('pos zakat lebih kecil dari zakat wajib: kekurangan terlihat', [posKecil.zakatPenuh, posKecil.zakat, posKecil.kurangZakat, posKecil.infak], [250000, 100000, 150000, 0]);
cek('29% dari 1.500.000 tidak kurang Rp1', H.bagianPersen(1500000, 0.29), 435000);

// Nisab berganti: bulan yang lalu tetap memakai nisab waktu itu
const Z = globalThis.BP_PARAMETER.zakat, zAsli = [Z.nisabBulanan, Z.nisabTahunan, Z.berlakuNisab, Z.nisabLama];
Z.nisabLama = [{ berlaku: '2026-02-21', bulanan: 7640144, tahunan: 91681728 }];
Z.nisabBulanan = 9000000; Z.nisabTahunan = 108000000; Z.berlakuNisab = '2027-02-15';
cek('nisab sebelum berganti', H.zakatPenghasilanBulan(8000000, '2027-01').wajib, true);
cek('nisab di bulan bergantinya SK', H.zakatPenghasilanBulan(8000000, '2027-02').wajib, false);
cek('nisab tahunan memakai angka akhir tahun itu', [H.zakatPenghasilanTahun(100000000, 0, 2026).wajib, H.zakatPenghasilanTahun(100000000, 0, 2027).wajib], [true, false]);
cek('nisab untuk tanggal sebelum catatan tertua', H.nisabPada('2025-05-01').bulanan, 7640144);
cek('tanpa tanggal memakai nisab terbaru', H.nisabPada().bulanan, 9000000);
Z.nisabBulanan = zAsli[0]; Z.nisabTahunan = zAsli[1]; Z.berlakuNisab = zAsli[2]; Z.nisabLama = zAsli[3];

// Zakat simpanan dan haul
const hs = H.statusHaul([{ tanggal: '2026-01-20', saldo: 100000000 }], '2026-12-25');
cek('haul berjalan mulai 20 Jan 2026', hs.berjalan.mulai, '2026-01-20');
cek('haul berakhir 9 Jan 2027', hs.berjalan.akhir, '2027-01-09');
cek('dari 25 Des 2026 tersisa 15 hari', hs.berjalan.sisaHari, 15);
cek('satu haul 354 hari', hs.berjalan.lamaHari, 354);
const hs2 = H.statusHaul([{ tanggal: '2026-01-20', saldo: 100000000 }], '2027-01-09');
cek('haul selesai: zakat 2,5 jt', [hs2.selesai.length, hs2.selesai[0].zakat], [1, 2500000]);
cek('haul baru dimulai di akhir haul', hs2.berjalan && hs2.berjalan.mulai, '2027-01-09');
const hs3 = H.statusHaul([
  { tanggal: '2026-01-20', saldo: 100000000 },
  { tanggal: '2026-06-01', saldo: 80000000 },
  { tanggal: '2026-07-01', saldo: 95000000 }
], '2026-12-25');
cek('haul dimulai ulang saat saldo turun', hs3.berjalan.mulai, '2026-07-01');
const hs5 = H.statusHaul([
  { tanggal: '2026-01-20', saldo: 100000000 },
  { tanggal: '2027-01-09', saldo: 5000000 }
], '2027-01-20');
cek('haul berakhir saat saldo di bawah nisab: tidak ada zakat', [hs5.selesai.length, hs5.berjalan], [0, null]);
const hs6 = H.statusHaul([
  { tanggal: '2026-01-20', saldo: 100000000 },
  { tanggal: '2026-05-01', saldo: 1000000 },
  { tanggal: '2026-05-01', saldo: 100000000 }
], '2026-12-25');
cek('salah ketik yang dibetulkan di hari yang sama tidak mengulang haul', hs6.berjalan.mulai, '2026-01-20');
const hs4 = H.statusHaul([{ tanggal: '2026-11-01', saldo: 25000000 }], '2026-12-04');
cek('belum mencapai nisab', [hs4.mencapaiNisab, hs4.berjalan], [false, null]);

// Zakat fitrah
cek('contoh 4 jiwa = 200 rb', H.zakatFitrah(4).total, 200000);
const jf = H.jadwalFitrah('2026-12-04');
cek('Idulfitri 1448 = 9 Mar 2027', [jf.tahunHijriah, jf.idulfitri], [1448, '2027-03-09']);
cek('awal Ramadan 1448 = 8 Feb 2027', jf.awalRamadan, '2027-02-08');
cek('pengingat 6 Mar 2027', jf.pengingat, '2027-03-06');
cek('belum masa pengingat pada 4 Des', jf.dalamMasaPengingat, false);
cek('masa pengingat pada 1 Mar 2027', H.jadwalFitrah('2027-03-01').dalamMasaPengingat, true);
cek('setelah Idulfitri pindah ke tahun berikutnya', H.jadwalFitrah('2027-03-20').tahunHijriah, 1449);
cek('2 Syawal masih zakat fitrah tahun ini', [H.jadwalFitrah('2027-03-10').tahunHijriah, H.jadwalFitrah('2027-03-10').idulfitri], [1448, '2027-03-09']);
cek('7 Syawal masih tahun ini, 8 Syawal sudah tahun berikutnya', [H.jadwalFitrah('2027-03-15').tahunHijriah, H.jadwalFitrah('2027-03-16').tahunHijriah], [1448, 1449]);
cek('masih diingatkan sehari sesudah 1 Syawal', [H.jadwalFitrah('2027-03-10').dalamMasaPengingat, H.jadwalFitrah('2027-03-11').dalamMasaPengingat], [true, false]);
const paramIdul = Z.idulfitri; Z.idulfitri = {};
cek('tanpa tanggal di parameter, 1 Syawal tetap ketemu dari kalender', [H.jadwalFitrah('2027-03-12').idulfitri, H.jadwalFitrah('2026-12-04').idulfitri], ['2027-03-09', '2027-03-09']);
Z.idulfitri = paramIdul;

// Simulasi pensiun
const sp = H.simulasiPensiun({ setoran: 800000, usia: 22, usiaPensiun: 55, imbalPersen: 0, target: 500000000 });
cek('total setoran 316,8 jt', sp.totalSetoran, 316800000);
cek('titik grafik 5, 15, 25, 33 tahun', sp.titik.map(x => x.tahun), [5, 15, 25, 33]);
cek('setoran dibutuhkan tanpa imbal', sp.setoranDibutuhkan, Math.ceil(500000000 / 396));
const sp2 = H.simulasiPensiun({ setoran: 800000, usia: 22, usiaPensiun: 55, imbalPersen: 6, target: 0 });
const i = 0.06 / 12, n = 396;
cek('nilai akhir dengan imbal 6%', sp2.nilaiAkhir, Math.round(800000 * (Math.pow(1 + i, n) - 1) / i));
cek('usia pensiun di bawah usia', H.simulasiPensiun({ setoran: 800000, usia: 60, usiaPensiun: 55 }).tahun, 0);

// Split bill (Kartu Logika E)
cek('total tagihan', H.totalTagihan(400000, 40000, 20000), 460000);
cek('bagi rata 4 orang', H.bagiRata(460000, 4), { perOrang: 115000, bagianSaya: 115000, sisa: 0 });
cek('bagi rata dengan sisa', H.bagiRata(100000, 3), { perOrang: 33333, bagianSaya: 33334, sisa: 1 });

// Tren beberapa bulan. Dompet t di luar buku kas; catatan pertama 12 Oktober; saldo awal semua dompet 1 juta.
const catat = (jenis, nominal, tanggal, dompetId = 'a') => ({ jenis, nominal, tanggal, dompetId, kategori: jenis === 'masuk' ? 'Gaji' : 'Makanan' });
const kirimDompet = (dari, ke, nominal, tanggal) => ({ dari, ke, nominal, tanggal });
const jt = (n) => Math.round(n * 1e6);
const dt = {
  bukuKas: { a: true, b: true, t: false },
  transaksi: [
    catat('masuk', jt(3), '2026-10-12'), catat('keluar', jt(1), '2026-10-20'),
    catat('masuk', jt(5), '2026-11-01'), catat('keluar', jt(2), '2026-11-05'), catat('keluar', jt(.5), '2026-11-25', 'b'),
    catat('masuk', jt(5), '2026-12-01'), catat('keluar', jt(1.5), '2026-12-10'), catat('masuk', jt(.1), '2026-12-15', 't')],
  pindah: [kirimDompet('a', 't', jt(1), '2026-11-02'), kirimDompet('a', 'b', jt(.3), '2026-11-03'), kirimDompet('t', 'a', jt(.2), '2026-12-03')],
  penyesuaian: [{ dompetId: 'a', selisih: -50000, tanggal: '2026-12-20' }]
};
const tren = H.trenBulanan(dt, '2026-12-22', 3, 9050000);
cek('tren: tiga bulan sampai bulan berjalan', tren.map((x) => x.bulan), ['2026-10', '2026-11', '2026-12']);
cek('tren: pemasukan dan pengeluaran hanya dari buku kas', tren.map((x) => [x.masuk, x.keluar]), [[jt(3), jt(1)], [jt(5), jt(2.5)], [jt(5), jt(1.5)]]);
cek('tren: pindah antardompet buku kas bukan sisihan', tren.map((x) => [x.sisih, x.ambil]), [[0, 0], [jt(1), 0], [0, jt(.2)]]);
cek('tren: sisa dan sisa di buku kas', tren.map((x) => [x.sisa, x.sisaBk]), [[jt(2), jt(2)], [jt(2.5), jt(1.5)], [jt(3.5), jt(3.7)]]);
cek('tren: total akhir bulan dihitung mundur dari total sekarang', tren.map((x) => x.total), [jt(3), jt(5.5), 9050000]);
cek('tren: perubahan total dibagi buku kas dan luar', tren.map((x) => [x.ubahBk, x.ubahLuar]), [[jt(2), 0], [jt(1.5), jt(1)], [jt(3.65), jt(-.1)]]);
cek('tren: bulan sebelum catatan pertama kosong', H.trenBulanan(dt, '2026-12-22', 6, 9050000).map((x) => [x.ada, x.total]).slice(0, 4), [[false, null], [false, null], [false, null], [true, jt(3)]]);
cek('tren: bulan tanpa catatan di tengah memakai total bulan sebelumnya', H.trenBulanan(dt, '2027-02-10', 3, 9050000).map((x) => [x.ada, x.masuk, x.total]), [[true, jt(5), 9050000], [true, 0, 9050000], [true, 0, 9050000]]);
const dtDepan = Object.assign({}, dt, { transaksi: dt.transaksi.concat(catat('keluar', jt(1), '2027-01-05')) });
cek('tren: catatan bertanggal bulan depan tidak mengubah total bulan lalu', H.trenBulanan(dtDepan, '2026-12-22', 3, 8050000).map((x) => x.total), [jt(3), jt(5.5), 8050000]);
cek('tren: tanpa catatan sama sekali', H.trenBulanan({ transaksi: [], pindah: [], penyesuaian: [], bukuKas: {} }, '2026-12-22', 3, 500000).map((x) => x.ada), [false, false, false]);

const pb = H.bulanPembanding(dt, '2026-12', '2026-12-22');
cek('pembanding bulan berjalan: sampai tanggal yang sama', [pb.bulan, pb.sampai, pb.masuk, pb.keluar], ['2026-11', 22, jt(5), jt(2)]);
const pb2 = H.bulanPembanding(dt, '2026-11', '2026-12-22');
cek('pembanding bulan lalu: sebulan penuh', [pb2.bulan, pb2.sampai, pb2.sisa], ['2026-10', 0, jt(2)]);
cek('pembanding yang baru dicatat tanggal 12 ditandai', [pb.mulai, pb2.mulai], [0, 12]);
cek('pembanding bulan pertama tidak ada', H.bulanPembanding(dt, '2026-10', '2026-12-22'), null);
cek('pembanding di hari terakhir bulan: sebulan penuh', [H.bulanPembanding(dt, '2026-12', '2026-12-30').keluar, H.bulanPembanding(dt, '2026-11', '2026-11-30').sampai], [jt(2.5), 0]);
cek('pembanding tanggal 5: catatan bulan lalu yang baru mulai tanggal 12 tidak ikut', (({ sampai, masuk, keluar }) => [sampai, masuk, keluar])(H.bulanPembanding(dt, '2026-11', '2026-11-05')), [5, 0, 0]);

const garis = (...y) => y.map((v, x) => ({ x, y: v }));
cek('arah naik dan besarnya per bulan', H.arahTren(garis(100, 120, 140, 160), 130), { arah: 'naik', perBulan: 20 });
cek('arah turun', H.arahTren(garis(200, 190, 150, 140, 120), 160).arah, 'turun');
cek('arah stabil', H.arahTren(garis(100, 103, 99, 101, 102), 101).arah, 'stabil');
cek('arah berubah-ubah', [H.arahTren(garis(100, 180, 110), 130).arah, H.arahTren(garis(50, 150, 60, 140, 55, 150), 100).arah], ['berubah', 'berubah']);
cek('satu bulan yang tidak biasa tidak membalik arah', H.arahTren(garis(100, 104, 108, 240, 116, 120), 130).arah, 'naik');
cek('kurang dari 3 bulan belum ada arahnya', [H.arahTren(garis(100, 200), 150), H.arahTren(garis(0, 0, 0), 0)], [null, null]);
cek('bulan yang terlewat dihitung jaraknya', H.arahTren([{ x: 0, y: 100 }, { x: 2, y: 140 }, { x: 5, y: 200 }], 150), { arah: 'naik', perBulan: 20 });

const dtArah = {
  bukuKas: {}, pindah: [], penyesuaian: [],
  transaksi: [catat('keluar', jt(9), '2026-05-15')].concat(...[[6, 5, 4], [7, 5, 3.8], [9, 5, 3], [10, 5, 2.6], [11, 5, 2.4]].map(([b, m, k]) => {
    const p = '2026-' + String(b).padStart(2, '0');
    return [catat('masuk', jt(m), p + '-01'), catat('keluar', jt(k), p + '-09')];
  }), [catat('keluar', jt(8), '2026-12-02')])
};
const arahU = H.arahKeuangan(dtArah, '2026-12-22', 12);
cek('arah keuangan: bulan berjalan, bulan pertama yang tidak penuh, dan bulan tanpa catatan tidak ikut', arahU.bulan.map((x) => x.bulan), ['2026-06', '2026-07', '2026-09', '2026-10', '2026-11']);
cek('arah keuangan: rata-rata dan arahnya', [arahU.masuk, arahU.keluar.rata, arahU.keluar.arah, arahU.sisa.rata, arahU.sisa.arah], [{ rata: jt(5), arah: 'stabil', perBulan: 0 }, jt(3.16), 'turun', jt(1.84), 'naik']);
cek('arah keuangan: baru dua bulan penuh', (({ bulan, keluar }) => [bulan.length, keluar.rata, keluar.arah])(H.arahKeuangan(dtArah, '2026-12-22', 2)), [2, jt(2.5), null]);
cek('arah keuangan: belum ada bulan penuh', (({ bulan, masuk }) => [bulan.length, masuk])(H.arahKeuangan(dt, '2026-11-20', 3)), [0, { rata: 0, arah: null, perBulan: 0 }]);

cek('skala grafik di angka rapi', [H.skalaRapi(0, 8900000, 3).nilai, H.skalaRapi(0, 6890000, 3).nilai, H.skalaRapi(0, 240000, 3).nilai], [[0, jt(5), jt(10)], [0, jt(2.5), jt(5), jt(7.5)], [0, 100000, 200000, 300000]]);
cek('skala grafik dengan nilai minus dan tanpa nilai', [H.skalaRapi(jt(-.9), jt(4.2), 3), H.skalaRapi(0, 0, 2).nilai], [{ min: jt(-2), maks: jt(6), nilai: [jt(-2), 0, jt(2), jt(4), jt(6)] }, [0, 50000, 100000]]);

cek('pengeluaran per tanggal', H.pengeluaranHarian([catat('keluar', 10000, '2026-12-01'), catat('keluar', 15000, '2026-12-01'), catat('masuk', 99999, '2026-12-01'), catat('keluar', 5000, '2026-12-03')]), { '2026-12-01': 25000, '2026-12-03': 5000 });
const harian = {};
[20, 25, 25, 30, 40, 60, 80, 100, 250, 900].forEach((n, i) => { harian['2026-12-' + String(i + 1).padStart(2, '0')] = n * 1000; });
cek('batas warna kalender mengikuti kebiasaan belanja', H.batasKalender(harian, '2026-12-22'), [40000, 75000, 300000]);
cek('batas warna kalender: belanja yang selalu sama tetap memberi tiga batas berbeda', H.batasKalender(Object.fromEntries(Object.keys(harian).map((t) => [t, 25000])), '2026-12-22'), [25000, 30000, 40000]);
cek('batas warna kalender sebelum cukup data', H.batasKalender({ '2026-12-01': 25000 }, '2026-12-22'), [50000, 150000, 500000]);
cek('batas warna kalender hanya melihat 12 bulan terakhir', H.batasKalender(Object.assign({}, harian, { '2025-12-31': 99000000 }), '2026-12-22'), [40000, 75000, 300000]);

console.log('\nLulus: ' + lulus + ', gagal: ' + gagal);
process.exit(gagal ? 1 : 0);
