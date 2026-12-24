// Jalankan dari folder app: node --test tests/logik.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logik.js';
import { dataContoh } from '../js/contoh.js';

const ISNIN = '2026-01-05';

test('masa waktu mengambil kira rehat', () => {
  const w = L.waktuHari({ mula: '07:30', bil: 7, tempoh: 30, rehatLepas: 5, rehatMinit: 20 });
  assert.equal(L.keJam(w[4].tamat), '10:00');
  assert.equal(L.keJam(w[5].mula), '10:20');
});

test('data contoh penuh dan tiada pertembungan', () => {
  const k = dataContoh();
  for (const s of k.slot) {
    assert.ok(k.subjek.some(x => x.id === s.subjek), s.subjek);
    assert.deepEqual(L.pertembunganGuru(k, s, s.id), []);
  }
  for (const c of k.kelas) assert.equal(new Set(k.slot.filter(s => s.kelas === c.id).map(s => s.hari + '-' + s.waktu)).size, 52);
});

test('susun slot: had hari, petak berisi, pertembungan dan gabungan', () => {
  const k = L.keadaanKosong();
  k.guru = [{ id: 'a', nama: 'A' }]; k.kelas = [{ id: 'x', nama: 'X' }, { id: 'y', nama: 'Y' }];
  const isi = { kelas: 'x', hari: 1, waktu: 1, subjek: 's-bm', guru: 'a', berturut: 2 };
  k.slot = L.susunSlot(k, isi).slot;
  assert.equal(k.slot.length, 2);
  assert.match(L.susunSlot(k, { ...isi, waktu: 2, subjek: 's-bi' }).ralat, /sudah diisi/);
  assert.match(L.susunSlot(k, { ...isi, waktu: 11 }).ralat, /hanya ada 11/);
  assert.equal(L.susunSlot(k, { ...isi, kelas: 'y' }).tembung.length, 2);
  assert.equal(L.susunSlot(k, { ...isi, kelas: 'y' }, { benarTembung: true }).slot.length, 4);
  // Mengubah slot sendiri bukan pertembungan.
  const ubah = L.susunSlot(k, { ...isi, berturut: 1, subjek: 's-bi' }, { gantiId: k.slot[0].id });
  assert.equal(ubah.slot.length, 2);
  // Kelas gabungan dikira sekali dalam beban.
  k.slot = L.susunSlot(k, { ...isi, kelas: 'y' }, { benarTembung: true }).slot;
  assert.equal(L.bebanGuru(k, 'a'), 2);
});

test('isi automatik: semua terisi, tiada guru bertindih, had dipatuhi', () => {
  const k = dataContoh();
  let r = { tiada: [{ guru: 'g0', waktu: null }, { guru: 'g11', waktu: null }, { guru: 'g13', waktu: [2, 3] }], baris: [] };
  r = L.isiAutomatik(k, ISNIN, L.selarasGanti(k, ISNIN, r));
  assert.ok(r.baris.length >= 8);
  const nampak = new Set();
  for (const b of r.baris) {
    assert.ok(b.ganti, 'terisi');
    assert.equal(L.halangan(k, ISNIN, r, b, b.ganti), null);
    const kunci = b.ganti + b.waktu;
    assert.ok(!nampak.has(kunci)); nampak.add(kunci);
  }
  for (const n of Object.values(L.kiraGanti({ ...k, ganti: { [ISNIN]: r } }))) assert.ok(n <= k.hadGanti);
});

test('waktu berkembar mendapat guru ganti yang sama', () => {
  const k = dataContoh();
  const r = L.isiAutomatik(k, ISNIN, L.selarasGanti(k, ISNIN, { tiada: [{ guru: 'g0', waktu: [6, 7] }], baris: [] }));
  assert.equal(r.baris.length, 2);
  assert.equal(r.baris[0].ganti, r.baris[1].ganti);
});

test('guru ganti yang kemudian tidak hadir dikeluarkan', () => {
  const k = dataContoh();
  let r = L.isiAutomatik(k, ISNIN, L.selarasGanti(k, ISNIN, { tiada: [{ guru: 'g0', waktu: null }], baris: [] }));
  const ganti = r.baris[0].ganti;
  r = L.selarasGanti(k, ISNIN, { ...r, tiada: [...r.tiada, { guru: ganti, waktu: null }] });
  assert.ok(r.baris.every(b => b.ganti !== ganti));
  assert.ok(r.baris.some(b => b.tiada === 'g0' && b.ganti), 'pilihan lain kekal');
});

test('guru dikecualikan tidak dicadangkan; tidak hadir separa hari', () => {
  const k = dataContoh();
  k.guru[17].kecuali = true;
  const r = L.selarasGanti(k, ISNIN, { tiada: [{ guru: 'g0', waktu: [6] }], baris: [] });
  assert.deepEqual(r.baris.map(b => b.waktu), [6]);
  assert.ok(!L.cadangan(k, ISNIN, r, r.baris[0]).some(c => c.guru === 'g17'));
});

test('minggu Ahad hingga Sabtu merentas tahun', () => {
  assert.deepEqual(L.julatMinggu('2026-01-01'), ['2025-12-28', '2026-01-03']);
});

test('kod guru unik tanpa gelaran', () => {
  assert.equal(L.kodGuru('Puan Aminah Yusof'), 'Aminah');
  assert.equal(L.kodGuru('Aminah Yusof', ['aminah']), 'Aminah Yusof');
  assert.equal(L.kodGuru('Aminah', ['Aminah']), 'Aminah 2');
});

test('sandaran: pergi balik kekal sama, data luar dibersihkan', () => {
  const k = dataContoh();
  k.ganti[ISNIN] = L.selarasGanti(k, ISNIN, { tiada: [{ guru: 'g0', waktu: null, sebab: 'Kursus' }], baris: [] });
  assert.deepEqual(L.bersihkan(JSON.parse(JSON.stringify(k))), k);
  assert.throws(() => L.bersihkan({ apa: 1 }), /bukan fail sandaran/);
  const jahat = JSON.parse(JSON.stringify(k));
  jahat.subjek[0].warna = 'red;background:url(x)';
  jahat.slot.push({ kelas: 'tiada', subjek: 's-bm', hari: 1, waktu: 1 });
  const bersih = L.bersihkan(jahat);
  assert.equal(bersih.subjek[0].warna, '#475569');
  assert.equal(bersih.slot.length, k.slot.length);
});
