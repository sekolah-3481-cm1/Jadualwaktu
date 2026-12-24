// Data contoh. Semua nama guru dan kelas di sini rekaan semata-mata.
import { keadaanKosong } from './logik.js';

const GURU = [
  'Aminah Yusof', 'Farid Hassan', 'Salmah Idris', 'Grace Lim', 'Kumar Raju', 'Hidayah Omar', 'Tan Wei Ling',
  'Zulkifli Bakar', 'Rohana Ismail', 'Devi Subramaniam', 'Azman Latif', 'Ustaz Hakim Zainal', 'Ustazah Mariam Saad',
  'Norhayati Kassim', 'Faizal Rahman', 'Lina Abdullah', 'Ustaz Syafiq Amin', 'Peter Anak Jugah',
];
const KELAS = ['1 Cempaka', '1 Melur', '2 Cempaka', '2 Melur', '3 Cempaka', '3 Melur'];

// Nombor guru (indeks GURU) bagi setiap kelas mengikut urutan KELAS.
const PENGAJAR = {
  BM: [0, 0, 1, 1, 2, 2], BI: [3, 3, 4, 4, 5, 5], MT: [6, 6, 7, 7, 8, 8], SN: [9, 9, 9, 10, 10, 10],
  PI: [11, 11, 11, 12, 12, 12], SEJ: [13, 13, 13, 13, 13, 13], PJK: [14, 14, 14, 14, 14, 14],
  PSV: [15, 15, 15, 15, 15, 15], RBT: [15, 15, 15, 15, 15, 15], BA: [16, 16, 16, 16, 16, 16],
};

// Blok masa seminggu bagi setiap subjek.
const BLOK = {
  BM: [2, 2, 2, 2, 1, 1], BI: [2, 2, 2, 2], MT: [2, 2, 2, 1, 1], SN: [2, 2, 2], PI: [2, 2, 2],
  SEJ: [2, 2], PJK: [2, 1], PSV: [2], RBT: [2], BA: [2],
};

// Satu baris bagi setiap kelas: Isnin hingga Jumaat.
const JADUAL = [
  ['PHP PI PI MT MT BM BM PSV PSV BI BI', 'MT SEJ SEJ BI BI BM BM PI PI SN SN', 'RBT RBT BI BI BM BM BM PJK PJK MT MT', 'PJK BA BA BM BM PI PI SN SN MT MT', 'SEJ SEJ BI BI BM SN SN MT'],
  ['PHP BI BI RBT RBT MT MT SN SN BM BM', 'BM PI PI BM BM SEJ SEJ MT MT BI BI', 'PI PI BM SEJ SEJ PSV PSV BI BI SN SN', 'MT MT PJK SN SN BM BM PI PI BI BI', 'MT PJK PJK BA BA MT BM BM'],
  ['PHP BM BM BA BA PI PI MT MT SN SN', 'BM PJK PJK MT MT SN SN BM BM BI BI', 'SN SN BM PI PI BI BI SEJ SEJ MT MT', 'MT BM BM BI BI RBT RBT SEJ SEJ BI BI', 'MT BM BM PI PI PSV PSV PJK'],
  ['PHP MT MT PI PI BI BI BM BM BM BM', 'BI BI BA BA BM MT MT PSV PSV SEJ SEJ', 'MT SN SN PJK PJK PI PI BM BM SEJ SEJ', 'BM RBT RBT MT MT SN SN BI BI BM BM', 'PI PI MT SN SN PJK BI BI'],
  ['PHP BM BM SN SN PJK PJK BI BI BM BM', 'BI BI PI PI BM RBT RBT SEJ SEJ MT MT', 'BI BI BM BM BM MT MT SN SN PSV PSV', 'SN SN SEJ SEJ MT MT MT BA BA PI PI', 'BM BM PI PI PJK BI BI MT'],
  ['PHP SEJ SEJ BM BM BI BI PI PI MT MT', 'PJK BM BM BI BI MT MT PI PI PSV PSV', 'BA BA MT PI PI SN SN BM BM PJK PJK', 'MT BI BI RBT RBT SEJ SEJ SN SN BM BM', 'MT MT BI BI BM BM SN SN'],
];

export function dataContoh() {
  const k = keadaanKosong();
  k.sekolah = 'Sekolah Contoh';
  k.guru = GURU.map((nama, i) => ({ id: 'g' + i, nama, kod: nama.replace(/^Ustaz(ah)? /, '').split(' ')[0], kecuali: false, sekat: [] }));
  k.kelas = KELAS.map((nama, i) => ({ id: 'k' + i, nama, sekat: [] }));
  const tambah = (c, hari, waktu, kod, guru) => k.slot.push({
    id: `c${c}${hari}${waktu}${kod}`, kelas: 'k' + c, hari, waktu, subjek: 's-' + kod.toLowerCase(),
    guru: guru === undefined ? null : 'g' + guru, bilik: kod === 'RBT' ? 'Bengkel' : '', ...(kod === 'PHP' ? {} : { auto: true }),
  });
  JADUAL.forEach((minggu, c) => minggu.forEach((hari, h) => hari.split(' ').forEach((kod, w) => {
    tambah(c, h + 1, w + 1, kod, PENGAJAR[kod]?.[c]);
    // Pendidikan Moral serentak dengan Pendidikan Islam di kelas tahun 1.
    if (kod === 'PI' && c < 2) tambah(c, h + 1, w + 1, 'PM', 17);
  })));
  // Agihan yang menghasilkan jadual di atas, supaya "Jana jadual" boleh terus dicuba.
  KELAS.forEach((_, c) => Object.entries(BLOK).forEach(([kod, corak]) => k.agihan.push({
    id: `a${c}${kod}`, kelas: 'k' + c, subjek: 's-' + kod.toLowerCase(), guru: 'g' + PENGAJAR[kod][c],
    bilik: kod === 'RBT' ? 'Bengkel' : '', corak: [...corak],
    serentak: kod === 'PI' && c < 2 ? { subjek: 's-pm', guru: 'g17' } : null,
  })));
  return k;
}
