/*
 * Budget+ · Parameter acuan
 * --------------------------------------------------------------
 * Semua angka acuan yang dipakai hitungan ada di berkas ini, lengkap
 * dengan sumber dan tanggal berlakunya. Bila acuan berganti (misalnya
 * SK BAZNAS 2027 terbit), cukup ubah nilai di sini. Kode hitungan
 * (hitung.js) dan tampilan (app.js) tidak perlu diubah.
 *
 * Nilai rupiah ditulis tanpa titik (7640144 = Rp7.640.144).
 * Persentase ditulis sebagai pecahan (0.025 = 2,5%).
 */
(function (root) {
  'use strict';

  root.BP_PARAMETER = {
    versi: '4 Desember 2026',

    zakat: {
      tarif: 0.025,
      nisabBulanan: 7640144,
      nisabTahunan: 91681728,
      sumberNisab:
        'SK Ketua BAZNAS No. 15 Tahun 2026 (ditetapkan 21 Februari 2026, diumumkan BAZNAS 24 Februari 2026). ' +
        'Setara 85 gram emas 14 karat dengan harga rata-rata emas 2025.',
      berlakuNisab: '2026-02-21',
      // Saat SK baru terbit: pindahkan angka di atas ke daftar ini sebelum menggantinya, misalnya
      // { berlaku: '2026-02-21', bulanan: 7640144, tahunan: 91681728 }. Bulan dan haul yang sudah
      // lewat tetap dihitung dengan nisab yang berlaku waktu itu.
      nisabLama: [],
      dasarPenghasilan: 'Penghasilan bruto (sebelum pajak dan biaya hidup), tanpa haul.',
      periodeTahunan: 'Januari–Desember',
      pembanding24Karat: {
        nilaiBulanan: 12800000,
        keterangan:
          'Bila memakai standar emas murni 24 karat, nisab sekitar Rp12,8 juta per bulan. ' +
          'Ditampilkan sebagai informasi, bukan dasar hitung.',
        sumber: 'Azzam (2026), skripsi Universitas Muhammadiyah Surakarta'
      },
      fitrahPerJiwa: 50000,
      sumberFitrah: 'Besaran zakat fitrah BAZNAS RI 2026: Rp50.000 per jiwa (setara 2,5 kg beras premium).',
      berlakuFitrah: '2026',
      kalenderHijriah: 'Umm al-Qura',
      // Idulfitri yang sudah diverifikasi. Untuk tahun lain, tanggal dihitung
      // otomatis dari kalender Umm al-Qura di browser.
      idulfitri: {
        '1448': {
          tanggal: '2027-03-09',
          keterangan:
            'Menurut kalender Umm al-Qura dan KHGT Muhammadiyah. Pemerintah memperkirakan 10 Maret 2027 ' +
            '(libur 10–11 Maret, menunggu sidang isbat). Pengingat memakai tanggal paling awal agar zakat fitrah tidak terlambat.'
        }
      },
      pengingatFitrahHariSebelum: 3,
      kanal: ['BAZNAS', 'LAZ resmi', 'Amil zakat di masjid'],
      infoPajak:
        'Hanya bukti setor BAZNAS atau LAZ resmi yang dapat menjadi pengurang penghasilan kena pajak.'
    },

    danaDarurat: {
      status: {
        lajang: { label: 'Lajang berpenghasilan tetap', awal: 3, penuh: 6, teks: '3–6× pengeluaran bulanan' },
        tanggungan: { label: 'Punya tanggungan', awal: 6, penuh: 12, teks: '6–12× pengeluaran bulanan' },
        lepas: { label: 'Pekerja lepas', awal: 6, penuh: null, teks: 'minimal 6× pengeluaran bulanan' }
      },
      bulanRataRata: 3,
      sumber: 'Anjuran OJK tentang dana darurat (dikutip detik.com, 2025).'
    },

    alokasi: {
      pos: [
        { kunci: 'kebutuhan', label: 'Kebutuhan', persen: 0.70, warna: 'kebutuhan',
          ket: 'Belanja harian, tagihan, dan cicilan' },
        { kunci: 'danaDarurat', label: 'Dana darurat', persen: 0.15, warna: 'dana-darurat',
          ket: 'Disarankan disimpan di tabungan syariah' },
        { kunci: 'pensiun', label: 'Pensiun', persen: 0.10, warna: 'pensiun',
          ket: 'Disarankan: reksa dana pasar uang syariah' },
        { kunci: 'zakatInfak', label: 'Zakat & infak', persen: 0.05, warna: 'zakat',
          ket: 'Zakat penghasilan 2,5% dan infak' }
      ],
      sumber:
        'Keputusan tim Budget+ (4 Desember 2026). Kebutuhan 70% sudah termasuk cicilan, setara pedoman OJK: ' +
        '40% biaya hidup + maksimal 30% cicilan.'
    },

    arusKas: {
      batas: { konsumsiMaks: 0.70, cicilanMaks: 0.30, tabunganMin: 0.10 },
      sumberBatas:
        'OJK, Buku Agenda Pengelolaan Keuangan. Batas cicilan 30% juga menjadi batas pinjaman daring sejak 2026.',
      rataNasional: {
        konsumsi: 0.736,
        cicilan: 0.101,
        tabungan: 0.164,
        sumber: 'Survei Konsumen Bank Indonesia, Oktober 2026',
        catatan: 'Hanya pembanding. Rata-rata nasional menggambarkan kebiasaan, bukan ukuran sehat.'
      }
    },

    pensiun: {
      usiaPensiunBawaan: 55,
      contohTarget: 500000000,
      titikGrafik: [5, 15, 25]
    },

    cicilan: {
      pengingatHariSebelum: 3,
      alasan:
        'Tunggakan pinjaman daring tercatat di SLIK OJK sejak 31 Juli 2025 dan bisa menghambat pengajuan kredit di masa depan.'
    },

    cadangan: {
      pengingatHari: 7
    },

    pengingatHarian: {
      jam: 20
    },

    kategori: {
      keluar: [
        { nama: 'Makanan', ikon: 'makanan' },
        { nama: 'Transportasi', ikon: 'transportasi' },
        { nama: 'Tagihan', ikon: 'struk' },
        { nama: 'Belanja', ikon: 'belanja' },
        { nama: 'Kesehatan', ikon: 'kesehatan' },
        { nama: 'Cicilan', ikon: 'kalender' },
        { nama: 'Zakat & infak', ikon: 'zakat' },
        { nama: 'Lainnya', ikon: 'lainnya' }
      ],
      masuk: [
        { nama: 'Gaji', ikon: 'dompet' },
        { nama: 'Usaha', ikon: 'grafik' },
        { nama: 'Bonus/THR', ikon: 'hadiah' },
        { nama: 'Lainnya', ikon: 'lainnya' }
      ],
      // Kategori khusus untuk cek arus kas
      cicilan: 'Cicilan',
      zakatInfak: 'Zakat & infak'
    },

    kontak: {
      nama: 'Tim Budget+ (Kelompok 6)',
      surel: 'pengaduan@budgetplus.example' // alamat contoh untuk prototipe
    },

    disclaimer: 'Hasil ini perkiraan, bukan nasihat investasi atau fatwa.'
  };
})(typeof window !== 'undefined' ? window : globalThis);
