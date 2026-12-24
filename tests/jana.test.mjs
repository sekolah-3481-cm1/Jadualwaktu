// Jalankan: node --test tests/jana.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { jana, bacaCorak, corakBlok, sediakan } from '../js/jana.js';
import { dataContoh } from '../js/contoh.js';
import * as L from '../js/logik.js';

function benih(n) { return () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; }; }

/** Semak semua peraturan keras dan pulangkan panjang larian setiap agihan. */
function semak(k, slot) {
  const guru = new Set();
  const kelas = new Map();
  for (const s of slot) {
    assert.ok(k.hari[s.hari].aktif && s.waktu <= k.hari[s.hari].bil, 'dalam grid');
    if (s.guru) {
      const g = [s.guru, s.hari, s.waktu].join();
      assert.ok(!guru.has(g), 'guru bertindih ' + g);
      guru.add(g);
      assert.ok(!k.guru.find(x => x.id === s.guru).sekat.includes(s.hari + '-' + s.waktu), 'sekatan guru');
    }
    const c = [s.kelas, s.hari, s.waktu].join();
    kelas.set(c, [...(kelas.get(c) || []), s.subjek]);
  }
  for (const [c, sub] of kelas) if (sub.length > 1) assert.deepEqual(sub.sort(), ['s-pi', 's-pm'], c);
}

test('corak blok', () => {
  assert.deepEqual(corakBlok(5, 2), [2, 2, 1]);
  assert.deepEqual(corakBlok(6, 3), [3, 3]);
  assert.deepEqual(bacaCorak('1 + 2,2'), [2, 2, 1]);
  assert.equal(bacaCorak(''), null);
  assert.equal(bacaCorak('9'), null);
});

test('data contoh: jadual penuh dijana, perhimpunan kekal, blok tidak merentas rehat', async () => {
  const k = dataContoh();
  k.guru[0].sekat = ['1-10', '1-11', '5-8'];
  const r = await jana(k, { rawak: benih(3) });
  assert.deepEqual(r.masalah, []);
  assert.deepEqual(r.gagal, []);
  semak(k, r.slot);
  assert.equal(r.slot.filter(s => s.subjek === 's-php' && s.waktu === 1 && s.hari === 1).length, 6);
  assert.equal(r.slot.filter(s => s.kelas === 'k0' && s.subjek === 's-bm').length, 10);
  // Blok RBT 2 waktu: bersebelahan dan tidak dipisahkan rehat selepas waktu 5.
  for (const c of k.kelas) {
    const [a, b] = r.slot.filter(s => s.kelas === c.id && s.subjek === 's-rbt').sort((x, y) => x.waktu - y.waktu);
    assert.equal(a.hari, b.hari);
    assert.equal(b.waktu, a.waktu + 1);
    assert.notEqual(a.waktu, 5);
  }
});

test('pengajaran yang diisi sendiri ditolak daripada agihan', () => {
  const k = dataContoh();
  k.slot = [1, 2].map(waktu => ({ id: 'm' + waktu, kelas: 'k0', hari: 2, waktu, subjek: 's-bm', guru: 'g0', bilik: '' }));
  const n = p => sediakan(k, p).blok.filter(b => b.kunci === 'k0|s-bm').map(b => b.n);
  assert.deepEqual(n(), [2, 2, 2, 1, 1]);
  assert.deepEqual(n({ semua: true }), [2, 2, 2, 2, 1, 1]);
});

test('agihan mustahil dilaporkan dan selebihnya masih disusun', async () => {
  const k = dataContoh();
  k.agihan[0].corak = Array(8).fill(2);
  const r = await jana(k, { rawak: benih(1), hadMs: 1500 });
  assert.ok(r.masalah.some(m => m.startsWith('1 Cempaka perlu')));
  assert.ok(r.gagal.length);
  semak(k, r.slot);
});

test('sekolah besar: 36 kelas, 1,800 waktu', async () => {
  const k = L.keadaanKosong();
  const beban = { bm: [[2, 2, 2, 1, 1], 3], bi: [[2, 2, 2, 1], 3], mt: [[2, 2, 2], 4], sn: [[2, 2, 2], 4], pi: [[2, 2, 2], 4], sej: [[2, 2, 1], 5], pjk: [[2, 1], 8], psv: [[2], 10], rbt: [[2, 2], 6], ba: [[2, 1], 8] };
  for (let c = 0; c < 36; c++) k.kelas.push({ id: 'k' + c, nama: 'K' + c, sekat: [] });
  for (const [kod, [corak, sebar]] of Object.entries(beban)) {
    for (let c = 0; c < 36; c++) {
      const guru = kod + Math.floor(c / sebar);
      if (!k.guru.some(g => g.id === guru)) k.guru.push({ id: guru, nama: guru, sekat: [] });
      k.agihan.push({ id: kod + c, kelas: 'k' + c, subjek: 's-' + kod, guru, bilik: '', corak, serentak: null });
    }
  }
  const mula = performance.now();
  const r = await jana(k, { rawak: benih(7) });
  console.log(`# besar: ${r.jumlah} waktu, baki ${r.gagal.length} blok, ulang ${r.ulang}, ${Math.round(performance.now() - mula)} ms`);
  assert.deepEqual(r.gagal, []);
  semak(k, r.slot);
});
