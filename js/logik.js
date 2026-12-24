// Logik jadual waktu: fungsi tulen tanpa DOM, supaya boleh diuji dengan Node.

export const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
export const BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
export const MAKS_WAKTU = 16;

const SUBJEK_LALAI = [
  ['Bahasa Melayu', 'BM', '#c2410c'], ['Bahasa Inggeris', 'BI', '#1d4ed8'], ['Matematik', 'MT', '#047857'],
  ['Sains', 'SN', '#0e7490'], ['Pendidikan Islam', 'PI', '#4d7c0f'], ['Pendidikan Moral', 'PM', '#a16207'],
  ['Sejarah', 'SEJ', '#92400e'], ['Pendidikan Jasmani dan Kesihatan', 'PJK', '#be123c'],
  ['Pendidikan Seni Visual', 'PSV', '#a21caf'], ['Reka Bentuk dan Teknologi', 'RBT', '#475569'],
  ['Bahasa Arab', 'BA', '#0f766e'], ['Perhimpunan', 'PHP', '#6b7280'],
];

export function idBaru() {
  return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
}

export function keadaanKosong() {
  return {
    versi: 1,
    sekolah: '',
    hadGanti: 2,
    hari: HARI.map((_, i) => ({
      aktif: i >= 1 && i <= 5, mula: '07:30', bil: i === 5 ? 8 : 11, tempoh: 30, rehatLepas: 5, rehatMinit: 20,
    })),
    guru: [],
    kelas: [],
    subjek: SUBJEK_LALAI.map(([nama, kod, warna]) => ({ id: 's-' + kod.toLowerCase(), nama, kod, warna })),
    agihan: [],
    slot: [],
    ganti: {},
  };
}

// ---------- Masa ----------

export function keMinit(jam) {
  const [j, m] = jam.split(':').map(Number);
  return j * 60 + m;
}

export function keJam(minit) {
  return Math.floor(minit / 60) % 24 + ':' + String(minit % 60).padStart(2, '0');
}

/** Senarai waktu bagi satu hari: [{no, mula, tamat}], masa dalam minit. */
export function waktuHari(tetapan) {
  const senarai = [];
  let t = keMinit(tetapan.mula);
  for (let no = 1; no <= tetapan.bil; no++) {
    senarai.push({ no, mula: t, tamat: t + tetapan.tempoh });
    t += tetapan.tempoh;
    if (no === tetapan.rehatLepas) t += tetapan.rehatMinit;
  }
  return senarai;
}

export function hariAktif(k) {
  return k.hari.map((h, i) => (h.aktif ? i : -1)).filter(i => i >= 0);
}

export function julatWaktu(k, hari, no) {
  const w = waktuHari(k.hari[hari])[no - 1];
  return w ? `${keJam(w.mula)}–${keJam(w.tamat)}` : '';
}

/** Slot di dalam grid semasa. Slot pada hari atau waktu yang ditutup disimpan tetapi tidak dikira. */
export function slotSah(k) {
  return k.slot.filter(s => k.hari[s.hari].aktif && s.waktu <= k.hari[s.hari].bil);
}

// ---------- Jadual ----------

/** Slot lain yang memakai guru yang sama pada masa yang sama. */
export function pertembunganGuru(k, { guru, hari, waktu }, abaikan = null) {
  if (!guru) return [];
  return slotSah(k).filter(s => s.id !== abaikan && s.guru === guru && s.hari === hari && s.waktu === waktu);
}

/** Bilangan waktu mengajar seminggu; kelas gabungan pada masa yang sama dikira sekali. */
export function bebanGuru(k, guru, hari = null) {
  const set = new Set();
  for (const s of slotSah(k)) {
    if (s.guru === guru && (hari === null || s.hari === hari)) set.add(s.hari + '-' + s.waktu);
  }
  return set.size;
}

/**
 * Simpan satu pengajaran, mungkin beberapa waktu berturut-turut.
 * Pulangkan {slot} yang baharu, atau {ralat} / {tembung} tanpa mengubah keadaan.
 */
export function susunSlot(k, isi, { gantiId = null, serentak = false, benarTembung = false } = {}) {
  const { kelas, hari, waktu, subjek, guru, bilik, berturut = 1 } = isi;
  if (!subjek) return { ralat: 'Pilih subjek dahulu.' };
  const akhir = waktu + berturut - 1;
  if (akhir > k.hari[hari].bil) return { ralat: `Hari ${HARI[hari]} hanya ada ${k.hari[hari].bil} waktu.` };
  const tinggal = k.slot.filter(s => s.id !== gantiId);
  const baharu = [];
  const tembung = [];
  for (let w = waktu; w <= akhir; w++) {
    const diSini = tinggal.filter(s => s.kelas === kelas && s.hari === hari && s.waktu === w);
    // Waktu pertama ketika mengubah slot boleh berkongsi dengan subjek serentak yang sedia ada.
    if (diSini.length && !serentak && !(gantiId && w === waktu)) return { ralat: `Waktu ${w} sudah diisi untuk kelas ini.` };
    if (diSini.some(s => s.subjek === subjek && s.guru === (guru || null))) return { ralat: `Subjek dan guru yang sama sudah ada pada waktu ${w}.` };
    tembung.push(...pertembunganGuru(k, { guru, hari, waktu: w }, gantiId));
    baharu.push({
      id: gantiId && w === waktu ? gantiId : idBaru(),
      kelas, hari, waktu: w, subjek, guru: guru || null, bilik: (bilik || '').trim(),
    });
  }
  if (tembung.length && !benarTembung) return { tembung };
  return { slot: [...tinggal, ...baharu] };
}

// ---------- Tarikh ----------

export function dariTarikh(iso) {
  const [t, b, h] = iso.split('-').map(Number);
  return new Date(t, b - 1, h);
}

export function keTarikh(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function tarikhPenuh(iso) {
  const d = dariTarikh(iso);
  return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

export function tambahHari(iso, n) {
  const d = dariTarikh(iso);
  d.setDate(d.getDate() + n);
  return keTarikh(d);
}

/** Ahad hingga Sabtu bagi minggu yang mengandungi tarikh ini. */
export function julatMinggu(iso) {
  const mula = tambahHari(iso, -dariTarikh(iso).getDay());
  return [mula, tambahHari(mula, 6)];
}

// ---------- Guru ganti ----------

export function rekodGanti(k, tarikh) {
  return k.ganti[tarikh] || { tiada: [], baris: [] };
}

export function tidakHadir(rekod, guru, waktu) {
  return rekod.tiada.some(t => t.guru === guru && (!t.waktu || t.waktu.includes(waktu)));
}

/** Mengapa guru ini tidak boleh mengganti baris ini? null jika boleh. */
export function halangan(k, tarikh, rekod, baris, guru) {
  const g = k.guru.find(x => x.id === guru);
  if (!g) return 'tiada dalam senarai';
  if (tidakHadir(rekod, guru, baris.waktu)) return 'tidak hadir';
  const hari = dariTarikh(tarikh).getDay();
  if (g.sekat?.includes(hari + '-' + baris.waktu)) return 'waktu disekat';
  if (pertembunganGuru(k, { guru, hari, waktu: baris.waktu }).length) return 'sedang mengajar';
  // Kelas gabungan guru yang sama boleh dijaga oleh seorang guru ganti.
  const sibuk = rekod.baris.some(b => b !== baris && b.id !== baris.id && b.ganti === guru && b.waktu === baris.waktu && b.tiada !== baris.tiada);
  return sibuk ? 'sudah mengganti kelas lain' : null;
}

/** Selaraskan baris kelas yang perlu diganti dengan jadual dan senarai tidak hadir. */
export function selarasGanti(k, tarikh, rekod) {
  const hari = dariTarikh(tarikh).getDay();
  // Bukan mengikut id, supaya pilihan kekal walaupun jadual dijana semula.
  const kunci = (waktu, kelas, subjek, tiada) => [waktu, kelas, subjek, tiada].join('|');
  const lama = new Map(rekod.baris.map(b => [kunci(b.waktu, b.kelas, b.subjek, b.tiada), b]));
  const baris = slotSah(k)
    .filter(s => s.hari === hari && s.guru && tidakHadir(rekod, s.guru, s.waktu))
    .sort((a, b) => a.waktu - b.waktu || namaKelas(k, a.kelas).localeCompare(namaKelas(k, b.kelas), 'ms', { numeric: true }))
    .map(s => ({
      id: s.id, waktu: s.waktu, kelas: s.kelas, subjek: s.subjek, bilik: s.bilik, tiada: s.guru,
      ganti: lama.get(kunci(s.waktu, s.kelas, s.subjek, s.guru))?.ganti || null,
    }));
  const baharu = { tiada: rekod.tiada, baris };
  for (const b of baris) if (b.ganti && halangan(k, tarikh, baharu, b, b.ganti)) b.ganti = null;
  return baharu;
}

/** Bilangan waktu mengganti bagi setiap guru antara dua tarikh (termasuk kedua-duanya). */
export function kiraGanti(k, dari = '', hingga = '9999') {
  const kira = {};
  for (const [tarikh, rekod] of Object.entries(k.ganti)) {
    if (tarikh < dari || tarikh > hingga) continue;
    const dilihat = new Set();
    for (const b of rekod.baris) {
      const kunci = b.ganti + '|' + b.waktu;
      if (!b.ganti || dilihat.has(kunci)) continue;
      dilihat.add(kunci);
      kira[b.ganti] = (kira[b.ganti] || 0) + 1;
    }
  }
  return kira;
}

/** Guru yang boleh mengganti satu baris, yang paling sesuai dahulu. */
export function cadangan(k, tarikh, rekod, baris) {
  const hari = dariTarikh(tarikh).getDay();
  const semua = { ...k, ganti: { ...k.ganti, [tarikh]: rekod } };
  const minggu = kiraGanti(semua, ...julatMinggu(tarikh));
  const hariIni = kiraGanti(semua, tarikh, tarikh);
  const jumlah = kiraGanti(semua);
  const slot = slotSah(k);
  return k.guru
    .filter(g => !g.kecuali && !halangan(k, tarikh, rekod, baris, g.id))
    .map(g => {
      const gantiHariIni = (hariIni[g.id] || 0) - (baris.ganti === g.id ? 1 : 0);
      return {
        guru: g.id,
        nama: g.nama,
        samaSubjek: slot.some(s => s.guru === g.id && s.subjek === baris.subjek),
        samaKelas: slot.some(s => s.guru === g.id && s.kelas === baris.kelas),
        minggu: (minggu[g.id] || 0) - (baris.ganti === g.id ? 1 : 0),
        jumlah: jumlah[g.id] || 0,
        mengajar: bebanGuru(k, g.id, hari),
        lebihHad: gantiHariIni >= k.hadGanti,
      };
    })
    .sort((a, b) => a.lebihHad - b.lebihHad
      || a.minggu - b.minggu
      || (b.samaKelas + b.samaSubjek) - (a.samaKelas + a.samaSubjek)
      || a.mengajar - b.mengajar
      || a.jumlah - b.jumlah
      || a.nama.localeCompare(b.nama, 'ms'));
}

/** Isi baris yang masih kosong dengan cadangan terbaik, tanpa melebihi had sehari. */
export function isiAutomatik(k, tarikh, rekod) {
  const hasil = { tiada: rekod.tiada, baris: rekod.baris.map(b => ({ ...b })) };
  for (const b of hasil.baris) {
    if (b.ganti) continue;
    const gabungan = hasil.baris.find(x => x !== b && x.tiada === b.tiada && x.waktu === b.waktu && x.ganti);
    if (gabungan) { b.ganti = gabungan.ganti; continue; }
    const calon = cadangan(k, tarikh, hasil, b).filter(c => !c.lebihHad);
    // Waktu berkembar: kekalkan guru ganti yang sama jika boleh.
    const tadi = hasil.baris.find(x => x.waktu === b.waktu - 1 && x.kelas === b.kelas && x.tiada === b.tiada)?.ganti;
    b.ganti = (calon.find(c => c.guru === tadi) || calon[0])?.guru || null;
  }
  return hasil;
}

// ---------- Nama ----------

export const namaGuru = (k, id) => k.guru.find(g => g.id === id)?.nama || (id ? 'Guru dipadam' : 'Tiada guru');
export const namaKelas = (k, id) => k.kelas.find(c => c.id === id)?.nama || 'Kelas dipadam';

/** Nama pendek unik untuk petak jadual: nama pertama tanpa gelaran. */
export function kodGuru(nama, sediaAda = []) {
  const gelaran = /^(cikgu|cik|puan|pn|encik|en|tuan|haji|hj|hajah|hjh|ustaz|ustazah|dr|datin|datuk|dato)\.?$/i;
  const kata = nama.trim().split(/\s+/).filter(x => !gelaran.test(x));
  const asas = kata[0] || nama.trim();
  const guna = new Set(sediaAda.map(x => x.toLowerCase()));
  for (const calon of [asas, kata.slice(0, 2).join(' ')]) if (!guna.has(calon.toLowerCase())) return calon;
  let n = 2;
  while (guna.has(`${asas} ${n}`.toLowerCase())) n++;
  return `${asas} ${n}`;
}

// ---------- Fail sandaran ----------

const teks = (x, maks = 120) => (typeof x === 'string' || typeof x === 'number' ? String(x).slice(0, maks) : '');
const nombor = (x, min, maks, lalai) => (Number.isFinite(+x) && x !== '' && x !== null ? Math.min(maks, Math.max(min, Math.round(+x))) : lalai);
const sekat = x => (Array.isArray(x) ? x.filter(y => /^[0-6]-([1-9]|1[0-6])$/.test(y)) : []);
const senarai = x => (Array.isArray(x) ? x.filter(y => y && typeof y === 'object') : []);

/** Bersihkan data luar. Lempar ralat jika bukan fail aplikasi ini. */
export function bersihkan(data) {
  if (!data || typeof data !== 'object' || data.versi !== 1 || !Array.isArray(data.slot) || !Array.isArray(data.hari)) {
    throw new Error('Fail ini bukan fail sandaran Loceng.');
  }
  const lalai = keadaanKosong();
  const k = {
    versi: 1,
    sekolah: teks(data.sekolah),
    hadGanti: nombor(data.hadGanti, 1, MAKS_WAKTU, 2),
    hari: lalai.hari.map((d, i) => {
      const h = data.hari[i] || {};
      return {
        aktif: !!h.aktif,
        mula: /^([01]\d|2[0-3]):[0-5]\d$/.test(h.mula) ? h.mula : d.mula,
        bil: nombor(h.bil, 1, MAKS_WAKTU, d.bil),
        tempoh: nombor(h.tempoh, 5, 120, d.tempoh),
        rehatLepas: nombor(h.rehatLepas, 0, MAKS_WAKTU, d.rehatLepas),
        rehatMinit: nombor(h.rehatMinit, 0, 120, d.rehatMinit),
      };
    }),
    guru: senarai(data.guru).map(g => ({ id: teks(g.id), nama: teks(g.nama), kod: teks(g.kod, 24), kecuali: !!g.kecuali, sekat: sekat(g.sekat) })),
    kelas: senarai(data.kelas).map(c => ({ id: teks(c.id), nama: teks(c.nama, 40), sekat: sekat(c.sekat) })),
    subjek: senarai(data.subjek).map(s => ({
      id: teks(s.id), nama: teks(s.nama), kod: teks(s.kod, 12), warna: /^#[0-9a-f]{6}$/i.test(s.warna) ? s.warna : '#475569',
    })),
    agihan: [],
    slot: [],
    ganti: {},
  };
  const ada = { guru: new Set(k.guru.map(x => x.id)), kelas: new Set(k.kelas.map(x => x.id)), subjek: new Set(k.subjek.map(x => x.id)) };
  k.agihan = senarai(data.agihan)
    .filter(a => ada.kelas.has(a.kelas) && ada.subjek.has(a.subjek) && Array.isArray(a.corak))
    .map(a => ({
      id: teks(a.id) || idBaru(), kelas: a.kelas, subjek: a.subjek, guru: ada.guru.has(a.guru) ? a.guru : null, bilik: teks(a.bilik, 40),
      corak: a.corak.filter(n => Number.isInteger(n) && n >= 1 && n <= 6).slice(0, 40),
      serentak: ada.subjek.has(a.serentak?.subjek) ? { subjek: a.serentak.subjek, guru: ada.guru.has(a.serentak.guru) ? a.serentak.guru : null } : null,
    }))
    .filter(a => a.corak.length);
  k.slot = senarai(data.slot)
    .filter(s => ada.kelas.has(s.kelas) && ada.subjek.has(s.subjek) && Number.isInteger(s.hari) && HARI[s.hari] && Number.isInteger(s.waktu) && s.waktu >= 1 && s.waktu <= MAKS_WAKTU)
    .map(s => ({
      id: teks(s.id) || idBaru(), kelas: s.kelas, hari: s.hari, waktu: s.waktu, subjek: s.subjek,
      guru: ada.guru.has(s.guru) ? s.guru : null, bilik: teks(s.bilik, 40),
      ...(s.auto ? { auto: true } : {}),
    }));
  for (const [tarikh, r] of Object.entries(data.ganti || {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tarikh) || !r) continue;
    k.ganti[tarikh] = {
      tiada: senarai(r.tiada).map(t => ({
        guru: teks(t.guru), sebab: teks(t.sebab),
        waktu: Array.isArray(t.waktu) ? t.waktu.filter(Number.isInteger) : null,
      })),
      baris: senarai(r.baris).filter(b => Number.isInteger(b.waktu)).map(b => ({
        id: teks(b.id), waktu: b.waktu, kelas: teks(b.kelas), subjek: teks(b.subjek), bilik: teks(b.bilik, 40),
        tiada: teks(b.tiada), ganti: b.ganti ? teks(b.ganti) : null,
      })),
    };
  }
  return k;
}
