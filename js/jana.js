// Penjana jadual: menyusun blok masa ke dalam grid tanpa guru atau kelas bertindih.
// Setiap blok diletakkan di tempat yang paling kurang mengganggu; blok yang terhalang
// dicabut dan disusun semula. Blok yang kerap dicabut menjadi semakin "berat".
import { HARI, MAKS_WAKTU, slotSah, idBaru, namaGuru, namaKelas } from './logik.js';

const PETAK = HARI.length * MAKS_WAKTU;
const petak = (hari, waktu) => hari * MAKS_WAKTU + waktu - 1;

/** "2+2+1" menjadi [2,2,1]; null jika tidak sah. */
export function bacaCorak(teks) {
  const n = String(teks).split(/[^0-9]+/).filter(Boolean).map(Number);
  return n.length && n.length <= 40 && n.every(x => x >= 1 && x <= 6) ? n.sort((a, b) => b - a) : null;
}

/** Pecahkan jumlah waktu kepada blok sebesar saiz; bakinya menjadi blok kecil. */
export function corakBlok(jumlah, saiz) {
  const corak = Array(Math.floor(jumlah / saiz)).fill(saiz);
  if (jumlah % saiz) corak.push(jumlah % saiz);
  return corak;
}

/** Tolak pengajaran yang sudah diisi sendiri daripada corak blok. */
function tolakTetap(corak, larian) {
  const baki = [...corak];
  for (let r of larian) {
    const sama = baki.indexOf(r);
    if (sama >= 0) { baki.splice(sama, 1); continue; }
    while (r > 0 && baki.length) {
      baki.sort((a, b) => b - a);
      const ambil = Math.min(r, baki[0]);
      baki[0] -= ambil;
      r -= ambil;
      if (!baki[0]) baki.shift();
    }
  }
  return baki;
}

function larianTetap(slot) {
  const ada = new Set(slot.map(s => petak(s.hari, s.waktu)));
  const larian = [];
  for (const p of ada) {
    if (ada.has(p - 1) && p % MAKS_WAKTU) continue;
    let n = 1;
    while ((p + n) % MAKS_WAKTU && ada.has(p + n)) n++;
    larian.push(n);
  }
  return larian;
}

/**
 * Sediakan masalah. Slot tanpa tanda auto (diisi sendiri) kekal, kecuali semua = true.
 * masalah: sebab yang membuat jadual lengkap mustahil, dalam ayat untuk pengguna.
 */
export function sediakan(k, { semua = false } = {}) {
  const tetap = semua ? [] : slotSah(k).filter(s => !s.auto);
  const sumber = new Map(); // id kelas atau guru -> nombor baris dalam jadual penghunian
  const no = id => { if (!sumber.has(id)) sumber.set(id, sumber.size); return sumber.get(id); };
  const tutup = new Map(); // nombor sumber -> Set petak yang tidak boleh diisi
  const tutupkan = (id, p) => { const n = no(id); if (!tutup.has(n)) tutup.set(n, new Set()); tutup.get(n).add(p); };
  for (const x of [...k.kelas, ...k.guru]) for (const s of x.sekat || []) { const [h, w] = s.split('-').map(Number); tutupkan(x.id, petak(h, w)); }
  for (const s of tetap) { tutupkan(s.kelas, petak(s.hari, s.waktu)); if (s.guru) tutupkan(s.guru, petak(s.hari, s.waktu)); }

  const blok = [];
  const masalah = [];
  const perlu = new Map();
  for (const a of k.agihan) {
    const sedia = tetap.filter(s => s.kelas === a.kelas && s.subjek === a.subjek && s.guru === a.guru);
    const id = [...new Set([a.kelas, a.guru, a.serentak?.guru].filter(Boolean))];
    const baris = id.map(no);
    for (const n of tolakTetap(a.corak, larianTetap(sedia))) {
      const mula = [];
      k.hari.forEach((h, hari) => {
        if (!h.aktif) return;
        for (let w = 1; w + n - 1 <= h.bil; w++) {
          const rentasRehat = h.rehatMinit > 0 && w <= h.rehatLepas && w + n - 1 > h.rehatLepas;
          if (rentasRehat) continue;
          let boleh = true;
          for (let i = 0; i < n && boleh; i++) boleh = !baris.some(r => tutup.get(r)?.has(petak(hari, w + i)));
          if (boleh) mula.push(petak(hari, w));
        }
      });
      const b = { agihan: a, n, baris, mula, kunci: a.kelas + '|' + a.subjek };
      if (!mula.length) masalah.push(`${namaKelas(k, a.kelas)}: blok ${n} waktu ${k.subjek.find(s => s.id === a.subjek)?.nama || ''} tiada tempat yang sesuai.`);
      blok.push(b);
      for (const x of id) perlu.set(x, (perlu.get(x) || 0) + n);
    }
  }
  const grid = [];
  k.hari.forEach((h, hari) => { if (h.aktif) for (let w = 1; w <= h.bil; w++) grid.push(petak(hari, w)); });
  for (const [id, n] of perlu) {
    const lapang = grid.filter(p => !tutup.get(no(id))?.has(p)).length;
    if (n > lapang) {
      const nama = k.kelas.some(c => c.id === id) ? namaKelas(k, id) : namaGuru(k, id);
      masalah.push(`${nama} perlu ${n} waktu tetapi hanya ${lapang} waktu yang boleh diisi.`);
    }
  }
  return { tetap, blok, masalah, bilSumber: sumber.size, hari: k.hari.filter(h => h.aktif).length };
}

export class Penyusun {
  constructor(sedia, rawak = Math.random) {
    this.blok = sedia.blok;
    this.rawak = rawak;
    this.jumlah = this.blok.reduce((t, b) => t + b.n, 0);
    const kunci = new Map();
    this.kunci = this.blok.map(b => { if (!kunci.has(b.kunci)) kunci.set(b.kunci, kunci.size); return kunci.get(b.kunci); });
    // Subjek yang bloknya lebih banyak daripada hari persekolahan memang terpaksa berulang.
    const kira = Array(kunci.size).fill(0);
    this.kunci.forEach(x => kira[x]++);
    this.ulangMin = kira.reduce((t, n) => t + Math.max(0, n - sedia.hari), 0);
    this.huni = Array.from({ length: sedia.bilSumber }, () => new Int32Array(PETAK).fill(-1));
    this.sehari = new Int16Array(kunci.size * HARI.length);
    this.pos = new Int16Array(this.blok.length).fill(-1);
    this.cop = new Int32Array(this.blok.length);
    this.copKini = 0;
    this.terbaik = null; // {baki, ulang, pos}
    const beban = Array(sedia.bilSumber).fill(0);
    for (const b of this.blok) for (const r of b.baris) beban[r] += b.n;
    this.sukar = this.blok.map(b => b.n * 100 + Math.max(...b.baris.map(r => beban[r])) - b.mula.length / 4);
  }

  letak(i, p) {
    const b = this.blok[i];
    for (const r of b.baris) for (let j = 0; j < b.n; j++) this.huni[r][p + j] = i;
    this.pos[i] = p;
    this.sehari[this.kunci[i] * HARI.length + Math.floor(p / MAKS_WAKTU)]++;
  }

  cabut(i) {
    const b = this.blok[i];
    const p = this.pos[i];
    for (const r of b.baris) for (let j = 0; j < b.n; j++) this.huni[r][p + j] = -1;
    this.pos[i] = -1;
    this.sehari[this.kunci[i] * HARI.length + Math.floor(p / MAKS_WAKTU)]--;
  }

  pulih(pos) {
    for (let i = 0; i < pos.length; i++) if (this.pos[i] >= 0) this.cabut(i);
    for (let i = 0; i < pos.length; i++) if (pos[i] >= 0) this.letak(i, pos[i]);
  }

  /** Blok yang menduduki tempat p untuk blok i. */
  penghalang(i, p) {
    const b = this.blok[i];
    const cop = ++this.copKini;
    const hasil = [];
    for (const r of b.baris) {
      for (let j = 0; j < b.n; j++) {
        const o = this.huni[r][p + j];
        if (o >= 0 && this.cop[o] !== cop) { this.cop[o] = cop; hasil.push(o); }
      }
    }
    return hasil;
  }

  langkah(giliran, berat, beratUlang) {
    const i = giliran.shift();
    const b = this.blok[i];
    let pilih = -1;
    let rendah = Infinity;
    for (const p of b.mula) {
      let kos = this.rawak() * 0.8 + beratUlang * this.sehari[this.kunci[i] * HARI.length + Math.floor(p / MAKS_WAKTU)];
      if (kos >= rendah) continue;
      for (const o of this.penghalang(i, p)) kos += berat[o];
      if (kos < rendah) { rendah = kos; pilih = p; }
    }
    if (pilih < 0) return; // tiada tempat langsung; dilaporkan oleh sediakan()
    for (const o of this.penghalang(i, pilih)) { this.cabut(o); berat[o] += 0.4; giliran.push(o); }
    this.letak(i, pilih);
  }

  ulang() {
    let n = 0;
    for (const x of this.sehari) if (x > 1) n += x - 1;
    return n;
  }

  catat() {
    let baki = this.jumlah;
    for (let i = 0; i < this.pos.length; i++) if (this.pos[i] >= 0) baki -= this.blok[i].n;
    const t = this.terbaik;
    if (t && baki > t.baki) return;
    const ulang = this.ulang();
    if (!t || baki < t.baki || ulang < t.ulang) this.terbaik = { baki, ulang, pos: this.pos.slice() };
  }

  /** Berjalan tanpa henti; pemanggil berhenti apabila puas hati atau masa tamat. */
  *jalan() {
    const mustahil = this.blok.filter(b => !b.mula.length).length;
    const berat = new Float64Array(this.blok.length);
    const setBerat = () => this.blok.forEach((b, i) => { berat[i] = b.n; });
    const had = 4000 + this.blok.length * 40;
    let kira = 0;
    for (;;) {
      this.pulih(new Int16Array(this.blok.length).fill(-1));
      setBerat();
      let giliran = this.blok.map((_, i) => i).sort((x, y) => this.sukar[y] - this.sukar[x] + (this.rawak() - 0.5) * 20);
      for (let n = 0; n < had && giliran.length; n++) {
        this.langkah(giliran, berat, 1.5);
        if (n >= this.blok.length && giliran.length < 12) this.catat();
        if (++kira % 100 === 0) yield;
      }
      this.catat();
      if (giliran.length || mustahil) { yield; continue; }
      // Lengkap. Kurangkan subjek yang berulang pada hari yang sama.
      for (;;) {
        const kini = this.ulang();
        if (kini <= this.ulangMin) { yield; break; }
        const calon = [];
        for (let i = 0; i < this.pos.length; i++) if (this.sehari[this.kunci[i] * HARI.length + Math.floor(this.pos[i] / MAKS_WAKTU)] > 1) calon.push(i);
        const asal = this.pos.slice();
        const mula = calon[Math.floor(this.rawak() * calon.length)];
        this.cabut(mula);
        giliran = [mula];
        setBerat();
        for (let n = 0; n < 150 && giliran.length; n++) {
          this.langkah(giliran, berat, 3);
          if (++kira % 100 === 0) yield;
        }
        if (giliran.length || this.ulang() > kini) this.pulih(asal);
        else this.catat();
      }
    }
  }

  selesai() {
    return this.terbaik?.baki === 0 && this.terbaik.ulang <= this.ulangMin;
  }
}

/** Tukar keputusan terbaik kepada slot jadual dan senarai blok yang tidak muat. */
export function hasil(sedia, penyusun) {
  const slot = [...sedia.tetap];
  const gagal = [];
  const pos = penyusun.terbaik?.pos || [];
  sedia.blok.forEach((b, i) => {
    const a = b.agihan;
    if (!(pos[i] >= 0)) { gagal.push({ kelas: a.kelas, subjek: a.subjek, guru: a.guru, n: b.n }); return; }
    for (let j = 0; j < b.n; j++) {
      const di = { kelas: a.kelas, hari: Math.floor(pos[i] / MAKS_WAKTU), waktu: pos[i] % MAKS_WAKTU + 1 + j, auto: true };
      slot.push({ id: idBaru(), ...di, subjek: a.subjek, guru: a.guru, bilik: a.bilik || '' });
      if (a.serentak) slot.push({ id: idBaru(), ...di, subjek: a.serentak.subjek, guru: a.serentak.guru, bilik: '' });
    }
  });
  return { slot, gagal };
}

/** Jalankan dalam kepingan kecil supaya halaman tidak beku. */
export async function jana(k, pilihan = {}) {
  const { semua, hadMs = 15000, kemasMs = 2500, kemajuan = () => {}, batal = () => false, rawak } = pilihan;
  const sedia = sediakan(k, { semua });
  const p = new Penyusun(sedia, rawak);
  const langkah = p.jalan();
  const mula = performance.now();
  const had = sedia.masalah.length ? Math.min(hadMs, 4000) : hadMs;
  let lengkapPada = null;
  if (sedia.blok.length) {
    for (;;) {
      const keping = performance.now();
      while (performance.now() - keping < 25 && !p.selesai()) langkah.next();
      const kini = performance.now();
      if (p.terbaik?.baki === 0) lengkapPada ??= kini;
      if (p.selesai() || batal() || kini - mula > had || (lengkapPada !== null && kini - lengkapPada > kemasMs)) break;
      kemajuan(p.terbaik ? p.jumlah - p.terbaik.baki : 0, p.jumlah);
      await new Promise(r => setTimeout(r));
    }
  }
  return { ...hasil(sedia, p), masalah: sedia.masalah, jumlah: p.jumlah, ulang: p.terbaik ? p.terbaik.ulang - p.ulangMin : 0 };
}
