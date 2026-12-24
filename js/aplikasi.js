import * as L from './logik.js';
import * as stor from './stor.js';
import { dataContoh } from './contoh.js';
import { jana, sediakan, bacaCorak, corakBlok } from './jana.js';

const $ = pemilih => document.querySelector(pemilih);
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const hariIni = () => L.keTarikh(new Date());

const permulaan = stor.muat();
let k = permulaan.k;
let sebelum = null; // JSON keadaan sebelum perubahan terakhir, untuk "Buat asal"
const TAB = ['kelas', 'guru', 'jana', 'ganti', 'data', 'tetapan'];
const ui = {
  tab: TAB.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'kelas',
  kelas: null, guru: null, tarikh: hariIni(), data: 'guru', pilihWaktu: null, sekat: '', laporan: null,
};
let kerja = null; // {batal} semasa jadual sedang dijana
let petak = null; // {hari, waktu, id, serentak} bagi dialog petak

// ---------- Perubahan keadaan ----------

function simpan(ubah, mesej = '', { lukisSemula = true } = {}) {
  sebelum = JSON.stringify(k);
  ubah();
  // Rekod lepas kekal seperti asal; hari ini dan akan datang mengikut jadual terkini.
  for (const t of Object.keys(k.ganti)) {
    if (t >= hariIni() || t === ui.tarikh && ui.tab === 'ganti') k.ganti[t] = L.selarasGanti(k, t, k.ganti[t]);
    if (!k.ganti[t].tiada.length) delete k.ganti[t];
  }
  const ok = stor.tulis(k);
  if (lukisSemula) lukis();
  else $('#nama-sekolah').textContent = k.sekolah;
  if (!ok) toast('Pelayar tidak dapat menyimpan data. Muat turun sandaran di Tetapan sekarang.');
  else if (mesej) toast(mesej, true);
}

let jamToast;
function toast(mesej, bolehUndur = false) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(mesej)}</span>${bolehUndur ? '<button data-aksi="undur">Buat asal</button>' : ''}`;
  t.hidden = false;
  clearTimeout(jamToast);
  jamToast = setTimeout(() => { t.hidden = true; }, 8000);
}

// ---------- Grid jadual ----------

/** isi(hari, waktu) memulangkan slot; butiran(slot) memulangkan teks bawah subjek. */
function gridHTML(isi, butiran, { klik = false, gabung = false } = {}) {
  const hari = L.hariAktif(k);
  if (!hari.length) return '<p class="nota">Tiada hari persekolahan dipilih. Pilih hari di Tetapan.</p>';
  const maks = Math.max(...hari.map(h => k.hari[h].bil));
  const masa = Object.fromEntries(hari.map(h => [h, L.waktuHari(k.hari[h])]));
  const rehat = new Set(hari.filter(h => k.hari[h].rehatMinit && k.hari[h].rehatLepas < k.hari[h].bil).map(h => k.hari[h].rehatLepas));
  const utama = w => masa[hari.find(h => masa[h][w - 1])][w - 1];
  const teksMasa = m => `${L.keJam(m.mula)}<br>${L.keJam(m.tamat)}`;

  let kepala = '<th class="hari" scope="col">Hari</th>';
  for (let w = 1; w <= maks; w++) {
    kepala += `<th scope="col"><b>${w}</b><small>${teksMasa(utama(w))}</small></th>`;
    if (rehat.has(w)) kepala += '<th class="krehat" scope="col"><span>Rehat</span></th>';
  }
  const kini = new Date().getDay();
  const baris = hari.map(h => {
    let sel = '';
    for (let w = 1; w <= maks; w++) {
      const m = masa[h][w - 1];
      let lebar = 1;
      if (!m) sel += '<td class="tutup"></td>';
      else {
        const slot = isi(h, w);
        const tanda = s => s.map(x => [x.subjek, x.guru, x.kelas, x.bilik].join()).sort().join('|');
        if (gabung && slot.length) {
          while (!rehat.has(w + lebar - 1) && masa[h][w + lebar - 1] && tanda(isi(h, w + lebar)) === tanda(slot)) lebar++;
        }
        const kad = slot.map(s => {
          const sub = k.subjek.find(x => x.id === s.subjek) || { kod: '?', warna: '#475569' };
          return `<span class="kad" style="--w:${esc(sub.warna)}"><b>${esc(sub.kod)}</b>${butiran(s)}</span>`;
        }).join('');
        const lain = m.mula !== utama(w).mula || m.tamat !== utama(w).tamat
          ? `<span class="masa-lain">${L.keJam(m.mula)}–${L.keJam(masa[h][w + lebar - 2].tamat)}</span>` : '';
        const label = `${L.HARI[h]} waktu ${w}, ${L.julatWaktu(k, h, w)}: ${slot.map(s => namaSubjek(s.subjek) + ', ' + L.namaGuru(k, s.guru)).join('; ') || 'kosong'}`;
        sel += `<td colspan="${lebar}">${klik
          ? `<button class="petak ${slot.length ? '' : 'kosong'}" id="p-${h}-${w}" data-aksi="petak" data-hari="${h}" data-waktu="${w}" aria-label="${esc(label)}">${lain}${kad}</button>`
          : `<div class="petak">${lain}${kad}</div>`}</td>`;
        w += lebar - 1;
      }
      if (rehat.has(w)) sel += '<td class="rehat"></td>';
    }
    return `<tr class="${h === kini ? 'kini' : ''}"><th class="hari" scope="row">${L.HARI[h]}</th>${sel}</tr>`;
  }).join('');
  return `<table class="grid"><thead><tr>${kepala}</tr></thead><tbody>${baris}</tbody></table>`;
}

const namaSubjek = id => k.subjek.find(s => s.id === id)?.nama || 'Subjek dipadam';
const kodGuru = id => k.guru.find(g => g.id === id)?.kod || '';

function gridKelas(id, pilihan) {
  const slot = L.slotSah(k).filter(s => s.kelas === id);
  return gridHTML((h, w) => slot.filter(s => s.hari === h && s.waktu === w), s => {
    const perluGuru = s.guru || s.subjek === 's-php' ? '' : '<span class="tiada">Tiada guru</span>';
    return `${s.guru ? `<span>${esc(kodGuru(s.guru))}</span>` : perluGuru}${s.bilik ? `<span>${esc(s.bilik)}</span>` : ''}`;
  }, pilihan);
}

function gridGuru(id, pilihan) {
  const slot = L.slotSah(k).filter(s => s.guru === id);
  return gridHTML((h, w) => slot.filter(s => s.hari === h && s.waktu === w),
    s => `<span>${esc(L.namaKelas(k, s.kelas))}</span>${s.bilik ? `<span>${esc(s.bilik)}</span>` : ''}`, pilihan);
}

/** Rumusan: bilangan waktu bagi setiap pasangan subjek dan guru/kelas. */
function rumusan(slot, lajur, nilai) {
  const kira = new Map();
  for (const s of slot) {
    const kunci = s.subjek + '|' + (s[lajur] || '');
    kira.set(kunci, (kira.get(kunci) || 0) + 1);
  }
  return [...kira].sort((a, b) => b[1] - a[1]).map(([kunci, n]) => {
    const [subjek, lain] = kunci.split('|');
    const warna = k.subjek.find(s => s.id === subjek)?.warna;
    return `<tr><td><span class="titik" style="--w:${esc(warna)}"></span>${esc(namaSubjek(subjek))}</td><td>${esc(nilai(lain))}</td><td class="angka">${n}</td></tr>`;
  }).join('');
}

// ---------- Paparan ----------

const pilihan = (senarai, dipilih) => senarai.map(x => `<option value="${esc(x.id)}" ${x.id === dipilih ? 'selected' : ''}>${esc(x.nama)}</option>`).join('');
const ikutNama = senarai => [...senarai].sort((a, b) => a.nama.localeCompare(b.nama, 'ms', { numeric: true }));

function pemilih(jenis, label) {
  return `<button class="btn segi" data-aksi="langkah" data-jenis="${jenis}" data-n="-1" aria-label="${label} sebelumnya">‹</button>
    <label class="medan">${label}<select id="pilih-${jenis}" data-ubah="pilih" data-jenis="${jenis}">${pilihan(ikutNama(k[jenis]), ui[jenis])}</select></label>
    <button class="btn segi" data-aksi="langkah" data-jenis="${jenis}" data-n="1" aria-label="${label} seterusnya">›</button>`;
}

function paparMula() {
  return `<section class="mula">
    <h1>Mula dengan jadual sekolah anda</h1>
    <ol>
      <li>Semak hari dan masa persekolahan di <b>Tetapan</b>.</li>
      <li>Masukkan nama guru dan kelas di <b>Data sekolah</b>. Senarai boleh ditampal terus.</li>
      <li>Tetapkan subjek dan blok masa di <b>Jana jadual</b> untuk menyusun secara automatik, atau klik petak di <b>Jadual kelas</b> untuk mengisi sendiri.</li>
    </ol>
    <div class="butang">
      <button class="btn utama" data-aksi="pergi" data-tab="data">Masukkan guru dan kelas</button>
      <button class="btn" data-aksi="contoh">Cuba dengan data contoh</button>
      <button class="btn" data-aksi="buka-fail">Buka fail sandaran</button>
    </div>
    <p class="pudar kecil">Data disimpan dalam pelayar ini sahaja dan tidak dihantar ke internet.</p>
  </section>`;
}

const PAPAR = {
  kelas() {
    if (!k.kelas.length) return paparMula();
    const slot = L.slotSah(k).filter(s => s.kelas === ui.kelas);
    const jumlah = L.hariAktif(k).reduce((n, h) => n + k.hari[h].bil, 0);
    const isi = new Set(slot.map(s => s.hari + '-' + s.waktu)).size;
    return `<div class="bar">${pemilih('kelas', 'Kelas')}<span class="jarak"></span>
        <button class="btn" data-aksi="cetak-kelas">Cetak kelas ini</button><button class="btn" data-aksi="cetak-semua-kelas">Cetak semua kelas</button></div>
      <div><h1>${esc(L.namaKelas(k, ui.kelas))}</h1><p class="pudar">${isi} daripada ${jumlah} waktu diisi. Klik petak untuk mengisi atau mengubah.</p></div>
      <div class="tatal">${gridKelas(ui.kelas, { klik: true })}</div>
      ${slot.length ? `<section class="panel"><h2>Subjek kelas ini</h2><div style="overflow-x:auto"><table class="senarai"><thead><tr><th>Subjek</th><th>Guru</th><th class="angka">Waktu seminggu</th></tr></thead><tbody>${rumusan(slot, 'guru', g => L.namaGuru(k, g))}</tbody></table></div></section>` : ''}`;
  },

  guru() {
    if (!k.guru.length) return paparMula();
    const slot = L.slotSah(k).filter(s => s.guru === ui.guru);
    return `<div class="bar">${pemilih('guru', 'Guru')}<span class="jarak"></span>
        <button class="btn" data-aksi="cetak-guru">Cetak guru ini</button><button class="btn" data-aksi="cetak-semua-guru">Cetak semua guru</button></div>
      <div><h1>${esc(L.namaGuru(k, ui.guru))}</h1><p class="pudar">${L.bebanGuru(k, ui.guru)} waktu mengajar seminggu. Jadual ini diambil daripada jadual kelas.</p></div>
      <div class="tatal">${gridGuru(ui.guru)}</div>
      ${slot.length ? `<section class="panel"><h2>Kelas yang diajar</h2><table class="senarai"><thead><tr><th>Subjek</th><th>Kelas</th><th class="angka">Waktu seminggu</th></tr></thead><tbody>${rumusan(slot, 'kelas', c => L.namaKelas(k, c))}</tbody></table></section>` : '<p class="nota">Guru ini belum ada dalam mana-mana jadual kelas.</p>'}`;
  },

  jana() {
    if (!k.guru.length || !k.kelas.length) return paparMula();
    const senarai = k.agihan.filter(a => a.kelas === ui.kelas);
    const n = a => a.corak.reduce((t, x) => t + x, 0);
    const jumlah = senarai.reduce((t, a) => t + n(a), 0);
    const { masalah } = sediakan(k);
    const kosong = k.kelas.filter(c => c.id !== ui.kelas && !k.agihan.some(a => a.kelas === c.id)).length;
    const guru = ikutNama(k.guru);
    const pilihGuru = (id, medan, dipilih, label) => `<select id="${medan}-${esc(id)}" data-ubah="agihan" data-id="${esc(id)}" data-medan="${medan}" aria-label="${esc(label)}"><option value="">Tiada guru</option>${pilihan(guru, dipilih)}</select>`;
    const baris = senarai.map(a => {
      const nama = namaSubjek(a.subjek);
      return `<tr><td><span class="titik" style="--w:${esc(k.subjek.find(s => s.id === a.subjek)?.warna)}"></span>${esc(nama)}</td>
        <td>${pilihGuru(a.id, 'guru', a.guru, 'Guru ' + nama)}</td>
        <td><input id="corak-${esc(a.id)}" value="${a.corak.join('+')}" data-ubah="agihan" data-id="${esc(a.id)}" data-medan="corak" aria-label="Blok masa ${esc(nama)}" style="min-width:130px"></td>
        <td class="angka">${n(a)}</td>
        <td><div class="serentak"><select id="serentak-${esc(a.id)}" data-ubah="agihan" data-id="${esc(a.id)}" data-medan="serentak" aria-label="Subjek serentak dengan ${esc(nama)}"><option value="">Tiada</option>${pilihan(k.subjek.filter(s => s.id !== a.subjek), a.serentak?.subjek)}</select>
          ${a.serentak ? pilihGuru(a.id, 'guru2', a.serentak.guru, 'Guru serentak dengan ' + nama) : ''}</div></td>
        <td class="angka"><button class="pautan bahaya" data-aksi="buang-agihan" data-id="${esc(a.id)}" aria-label="Buang ${esc(nama)}">Buang</button></td></tr>`;
    }).join('');
    const l = ui.laporan;
    const senaraiTeks = x => `<ul>${x.slice(0, 12).map(y => `<li>${esc(y)}</li>`).join('')}${x.length > 12 ? `<li>dan ${x.length - 12} lagi</li>` : ''}</ul>`;
    const laporan = !l ? '' : l.gagal.length
      ? `<div class="nota merah"><p><b>${l.gagal.length} blok belum dapat disusun.</b> Kurangkan sekatan, kecilkan blok atau tukar guru, kemudian jana semula.</p>${senaraiTeks(l.gagal)}</div>`
      : `<div class="nota baik"><p><b>Siap. Semua ${l.jumlah} waktu disusun tanpa guru bertindih.</b>${l.ulang ? ` ${l.ulang} kali subjek terpaksa diulang pada hari yang sama.` : ''}</p>
          <div class="butang"><button class="btn" data-aksi="pergi" data-tab="kelas">Lihat jadual kelas</button><button class="btn" data-aksi="pergi" data-tab="guru">Lihat jadual guru</button></div></div>`;

    const [jenis, ...sisa] = ui.sekat.split(':');
    const sasaran = k[jenis]?.find(x => x.id === sisa.join(':'));
    const grup = (j, label) => `<optgroup label="${label}">${ikutNama(k[j]).map(x => `<option value="${j}:${esc(x.id)}" ${x === sasaran ? 'selected' : ''}>${esc(x.nama)}${x.sekat?.length ? ` (${x.sekat.length} waktu disekat)` : ''}</option>`).join('')}</optgroup>`;
    const gridSekat = !sasaran ? '' : `<div class="sekat">${L.hariAktif(k).map(h => `<div class="cip" role="group" aria-label="${L.HARI[h]}"><span>${L.HARI[h]}</span>${Array.from({ length: k.hari[h].bil }, (_, i) => {
      const s = `${h}-${i + 1}`;
      return `<button id="sk-${s}" data-aksi="sekat" data-s="${s}" aria-pressed="${!!sasaran.sekat?.includes(s)}" title="${L.julatWaktu(k, h, i + 1)}">${i + 1}</button>`;
    }).join('')}</div>`).join('')}</div>`;

    return `<div><h1>Jana jadual</h1><p class="pudar">Tetapkan subjek, guru dan blok masa bagi setiap kelas. Aplikasi menyusun semuanya tanpa guru bertindih.</p></div>
      <section class="panel"><h2>Jana</h2>
        ${masalah.length ? `<div class="nota"><p><b>Perlu dibetulkan supaya jadual boleh lengkap:</b></p>${senaraiTeks(masalah)}</div>` : ''}
        <label class="tanda"><input type="checkbox" id="semua">Susun semula semuanya, termasuk pengajaran yang diisi sendiri</label>
        <p class="pudar kecil">Jika tidak ditanda, pengajaran yang anda isi atau ubah sendiri di Jadual kelas kekal di tempatnya.</p>
        <div class="butang"><button class="btn utama" data-aksi="jana" ${k.agihan.length ? '' : 'disabled'}>Jana jadual semua kelas</button></div>
        ${laporan}</section>
      <section class="panel"><div class="bar">${pemilih('kelas', 'Kelas')}<span class="jarak"></span>
          ${senarai.length && kosong ? `<button class="btn" data-aksi="salin-agihan">Salin subjek ke ${kosong} kelas yang masih kosong</button>` : ''}</div>
        <h2>Subjek dan blok masa ${esc(L.namaKelas(k, ui.kelas))}: ${jumlah} waktu seminggu</h2>
        ${senarai.length ? `<div style="overflow-x:auto"><table class="senarai agihan"><thead><tr><th>Subjek</th><th>Guru</th><th>Blok masa</th><th class="angka">Waktu</th><th>Serentak dengan</th><th></th></tr></thead><tbody>${baris}</tbody></table></div>
          <p class="pudar kecil">2+2+1 bermaksud dua blok 2 waktu dan satu waktu tunggal. Blok tidak akan merentas waktu rehat.</p>` : ''}
        <form data-hantar="agihan" class="bar">
          <label class="medan">Subjek<select name="subjek" id="ag-subjek" required><option value="">Pilih subjek</option>${pilihan(k.subjek)}</select></label>
          <label class="medan">Guru<select name="guru" id="ag-guru"><option value="">Tiada guru</option>${pilihan(guru)}</select></label>
          <label class="medan">Waktu seminggu<input type="number" name="jumlah" id="ag-jumlah" min="1" max="20" value="4" required style="width:110px"></label>
          <label class="medan">Saiz blok<select name="saiz" id="ag-saiz"><option value="1">Tunggal</option><option value="2" selected>Blok 2 waktu</option><option value="3">Blok 3 waktu</option><option value="4">Blok 4 waktu</option></select></label>
          <button class="btn utama">Tambah subjek</button></form></section>
      <section class="panel"><h2>Waktu yang disekat</h2>
        <p class="pudar">Pilih guru atau kelas, kemudian klik waktu yang tidak boleh diisi. Contohnya guru bermesyuarat, atau kelas tahap 1 yang pulang awal.</p>
        <label class="medan" style="max-width:360px">Guru atau kelas<select id="sekat" data-ubah="sekat"><option value="">Pilih</option>${grup('guru', 'Guru')}${grup('kelas', 'Kelas')}</select></label>
        ${gridSekat}</section>`;
  },

  ganti() {
    if (!k.guru.length || !k.kelas.length) return paparMula();
    const t = ui.tarikh;
    const hari = L.dariTarikh(t).getDay();
    const buka = k.hari[hari].aktif;
    const r = L.rekodGanti(k, t);
    const belum = r.baris.filter(b => !b.ganti).length;
    const belumTiada = ikutNama(k.guru.filter(g => !r.tiada.some(x => x.guru === g.id)));
    const waktu = Array.from({ length: k.hari[hari].bil }, (_, i) => i + 1);

    const orang = r.tiada.map((x, i) => `<div class="orang">
      <div><div><b>${esc(L.namaGuru(k, x.guru))}</b><br><span class="pudar kecil">${esc(x.sebab || 'Tiada sebab dicatat')} · ${x.waktu ? 'waktu ' + (x.waktu.join(', ') || 'belum dipilih') : 'sepanjang hari'}</span></div>
      <button class="pautan bahaya" data-aksi="buang-tiada" data-i="${i}" aria-label="Buang ${esc(L.namaGuru(k, x.guru))}">Buang</button></div>
      ${ui.pilihWaktu === x.guru ? `<div class="cip" role="group" aria-label="Waktu tidak hadir">${waktu.map(w => `<button id="tw-${i}-${w}" data-aksi="waktu-tiada" data-i="${i}" data-w="${w}" aria-pressed="${!x.waktu || x.waktu.includes(w)}">${w}</button>`).join('')}</div>`
        : `<div><button class="pautan" data-aksi="pilih-waktu" data-guru="${esc(x.guru)}">Tidak hadir sebahagian hari sahaja</button></div>`}
    </div>`).join('');

    const baris = r.baris.map((b, i) => `<tr class="${b.ganti ? '' : 'belum'}">
      <td><b>Waktu ${b.waktu}</b><br><span class="pudar kecil">${L.julatWaktu(k, hari, b.waktu)}</span></td>
      <td><b>${esc(L.namaKelas(k, b.kelas))}</b><br><span class="kecil">${esc(namaSubjek(b.subjek))}${b.bilik ? ' · ' + esc(b.bilik) : ''}</span></td>
      <td>${esc(L.namaGuru(k, b.tiada))}</td>
      <td>${pilihGanti(t, r, b, i)}</td></tr>`).join('');

    const kiraMinggu = L.kiraGanti(k, ...L.julatMinggu(t));
    const kiraSemua = L.kiraGanti(k);
    const rekod = k.guru.filter(g => kiraSemua[g.id]).sort((a, b) => kiraSemua[b.id] - kiraSemua[a.id]);

    return `<div class="bar">
        <button class="btn segi" data-aksi="tarikh" data-n="-1" aria-label="Hari persekolahan sebelumnya">‹</button>
        <label class="medan">Tarikh<input type="date" id="tarikh" data-ubah="tarikh" value="${t}"></label>
        <button class="btn segi" data-aksi="tarikh" data-n="1" aria-label="Hari persekolahan seterusnya">›</button>
        <button class="btn" data-aksi="tarikh" data-n="0">Hari ini</button>
        <span class="jarak"></span>
        <button class="btn" data-aksi="salin-ganti" ${r.baris.length ? '' : 'disabled'}>Salin untuk WhatsApp</button>
        <button class="btn" data-aksi="cetak-ganti" ${r.baris.length ? '' : 'disabled'}>Cetak</button></div>
      <h1>${L.tarikhPenuh(t)}</h1>
      ${buka ? `<div class="dua">
        <section class="panel"><h2>Guru tidak hadir</h2>
          <form data-hantar="tiada" class="panel" style="border:0;padding:0">
            <label class="medan">Guru<select name="guru" id="tiada-guru" required><option value="">Pilih guru</option>${pilihan(belumTiada)}</select></label>
            <label class="medan">Sebab (pilihan)<input name="sebab" list="sebab" maxlength="120" autocomplete="off"></label>
            <datalist id="sebab"><option>Cuti sakit</option><option>Cuti rehat khas</option><option>Kursus</option><option>Mesyuarat</option><option>Mengiringi murid</option></datalist>
            <button class="btn utama">Tandakan tidak hadir</button>
          </form>${orang}</section>
        <section class="panel">
          <div class="bar"><div><h2>Kelas yang perlu diganti</h2>
            ${r.baris.length ? `<p class="status ${belum ? 'belum' : ''}">${belum ? `${belum} daripada ${r.baris.length} belum ada guru ganti` : 'Semua kelas sudah ada guru ganti'}</p>` : ''}</div>
            <span class="jarak"></span>
            ${belum ? '<button class="btn utama" data-aksi="isi-auto">Isi automatik</button>' : ''}
            ${r.baris.some(b => b.ganti) ? '<button class="btn" data-aksi="kosong-ganti">Kosongkan pilihan</button>' : ''}</div>
          ${r.baris.length ? `<table class="senarai jadual-ganti"><thead><tr><th>Waktu</th><th>Kelas</th><th>Tidak hadir</th><th>Guru ganti</th></tr></thead><tbody>${baris}</tbody></table>`
            : `<p class="pudar">${r.tiada.length ? 'Guru yang tidak hadir tiada kelas pada masa itu.' : 'Tandakan guru yang tidak hadir. Kelas mereka akan disenaraikan di sini.'}</p>`}
        </section></div>` : `<p class="nota">${L.HARI[hari]} bukan hari persekolahan. Tukar tarikh, atau buka hari ini di Tetapan.</p>`}
      ${rekod.length ? `<section class="panel"><h2>Rekod mengganti</h2><table class="senarai"><thead><tr><th>Guru</th><th class="angka">Minggu ini</th><th class="angka">Keseluruhan</th></tr></thead><tbody>
        ${rekod.map(g => `<tr><td>${esc(g.nama)}</td><td class="angka">${kiraMinggu[g.id] || 0}</td><td class="angka">${kiraSemua[g.id]}</td></tr>`).join('')}</tbody></table></section>` : ''}`;
  },

  data() {
    const tab = [['guru', 'Guru'], ['kelas', 'Kelas'], ['subjek', 'Subjek']]
      .map(([id, nama]) => `<button class="btn" data-aksi="tab-data" data-id="${id}" aria-pressed="${ui.data === id}">${nama} (${k[id].length})</button>`).join('');
    const j = ui.data;
    const slot = L.slotSah(k);
    const medan = (x, nama, label, tambahan = '') => `<input id="${nama}-${esc(x.id)}" value="${esc(x[nama])}" data-ubah="medan" data-id="${esc(x.id)}" data-medan="${nama}" aria-label="${label} ${esc(x.nama)}" ${tambahan}>`;
    const buang = x => `<td class="angka"><button class="pautan bahaya" data-aksi="buang-data" data-id="${esc(x.id)}" aria-label="Buang ${esc(x.nama)}">Buang</button></td>`;
    const kepala = {
      guru: '<th>Nama</th><th>Nama pendek</th><th class="angka">Waktu seminggu</th><th>Kecuali daripada ganti</th><th></th>',
      kelas: '<th>Nama kelas</th><th class="angka">Waktu diisi</th><th></th>',
      subjek: '<th>Nama</th><th>Kod</th><th>Warna</th><th></th>',
    }[j];
    const senarai = j === 'subjek' ? k.subjek : ikutNama(k[j]);
    const baris = senarai.map(x => '<tr>' + ({
      guru: () => `<td>${medan(x, 'nama', 'Nama', 'style="min-width:190px"')}</td><td>${medan(x, 'kod', 'Nama pendek', 'maxlength="24" style="min-width:110px"')}</td><td class="angka">${L.bebanGuru(k, x.id)}</td><td><input type="checkbox" id="kecuali-${esc(x.id)}" data-ubah="medan" data-id="${esc(x.id)}" data-medan="kecuali" ${x.kecuali ? 'checked' : ''} aria-label="Kecualikan ${esc(x.nama)} daripada mengganti"></td>`,
      kelas: () => `<td>${medan(x, 'nama', 'Nama kelas', 'maxlength="40"')}</td><td class="angka">${new Set(slot.filter(s => s.kelas === x.id).map(s => s.hari + '-' + s.waktu)).size}</td>`,
      subjek: () => `<td>${medan(x, 'nama', 'Nama', 'style="min-width:190px"')}</td><td>${medan(x, 'kod', 'Kod', 'maxlength="12" style="min-width:80px"')}</td><td><input type="color" id="warna-${esc(x.id)}" value="${esc(x.warna)}" data-ubah="medan" data-id="${esc(x.id)}" data-medan="warna" aria-label="Warna ${esc(x.nama)}"></td>`,
    }[j])() + buang(x) + '</tr>').join('');
    const nama = { guru: 'guru', kelas: 'kelas', subjek: 'subjek' }[j];
    return `<h1>Data sekolah</h1><div class="tab-kecil">${tab}</div>
      <div class="dua"><form class="panel" data-hantar="tambah"><h2>Tambah ${nama}</h2>
        <label class="medan">Satu nama setiap baris. Boleh tampal daripada Excel.<textarea name="senarai" id="tambah-senarai" rows="6" required></textarea></label>
        <button class="btn utama">Tambah ${nama}</button>
        ${j === 'guru' ? '<p class="pudar kecil">Nama pendek dipaparkan dalam petak jadual. Jika guru baharu mengambil alih semua kelas guru lama, tukar sahaja nama guru lama itu.</p>' : ''}</form>
      <section class="panel" style="overflow-x:auto">${senarai.length ? `<table class="senarai"><thead><tr>${kepala}</tr></thead><tbody>${baris}</tbody></table>` : `<p class="pudar">Belum ada ${nama}.</p>`}</section></div>`;
  },

  tetapan() {
    const angka = (i, m, min, maks, label) => `<input type="number" id="${m}-${i}" min="${min}" max="${maks}" value="${k.hari[i][m]}" data-ubah="hari" data-i="${i}" data-medan="${m}" aria-label="${label} ${L.HARI[i]}" style="min-width:76px">`;
    const sandaran = stor.tarikhSandaran();
    return `<h1>Tetapan</h1>
      <section class="panel"><h2>Sekolah</h2><div class="bar">
        <label class="medan" style="flex:1 1 260px">Nama sekolah<input id="sekolah" value="${esc(k.sekolah)}" data-ubah="sekolah" maxlength="120"></label>
        <label class="medan">Had mengganti sehari bagi seorang guru<input type="number" id="had" min="1" max="${L.MAKS_WAKTU}" value="${k.hadGanti}" data-ubah="had"></label></div></section>
      <section class="panel"><h2>Hari dan masa</h2><div id="luar-grid">${notaLuarGrid()}</div>
        <div style="overflow-x:auto"><table class="senarai"><thead><tr><th>Hari</th><th>Mula</th><th>Bilangan waktu</th><th>Minit satu waktu</th><th>Rehat selepas waktu</th><th>Minit rehat</th></tr></thead><tbody>
        ${L.HARI.map((nama, i) => `<tr><td><label class="tanda"><input type="checkbox" id="aktif-${i}" data-ubah="hari" data-i="${i}" data-medan="aktif" ${k.hari[i].aktif ? 'checked' : ''}>${nama}</label></td>
          <td><input type="time" id="mula-${i}" value="${k.hari[i].mula}" data-ubah="hari" data-i="${i}" data-medan="mula" aria-label="Masa mula ${nama}"></td>
          <td>${angka(i, 'bil', 1, L.MAKS_WAKTU, 'Bilangan waktu')}</td><td>${angka(i, 'tempoh', 5, 120, 'Minit satu waktu')}</td>
          <td>${angka(i, 'rehatLepas', 0, L.MAKS_WAKTU, 'Rehat selepas waktu')}</td><td>${angka(i, 'rehatMinit', 0, 120, 'Minit rehat')}</td></tr>`).join('')}</tbody></table></div>
        <p class="pudar kecil">Isi 0 pada "Rehat selepas waktu" jika tiada rehat.</p></section>
      <section class="panel"><h2>Sandaran data</h2>
        <p>Jadual disimpan dalam pelayar pada peranti ini sahaja. Muat turun sandaran selalu, dan guna fail itu untuk memindahkan jadual ke komputer lain.</p>
        <p class="pudar kecil">${sandaran ? 'Sandaran terakhir: ' + L.tarikhPenuh(sandaran) : 'Belum pernah disandarkan pada peranti ini.'}</p>
        <div class="butang"><button class="btn utama" data-aksi="sandar">Muat turun sandaran</button><button class="btn" data-aksi="buka-fail">Buka fail sandaran</button></div></section>
      <section class="panel"><h2>Mula semula</h2><div class="butang"><button class="btn" data-aksi="contoh">Muat data contoh</button><button class="btn bahaya" data-aksi="padam-semua">Padam semua data</button></div></section>`;
  },
};

function notaLuarGrid() {
  const n = k.slot.length - L.slotSah(k).length;
  return n ? `<p class="nota">${n} pengajaran berada pada hari atau waktu yang telah ditutup. Ia masih disimpan dan akan muncul semula jika waktu itu dibuka.</p>` : '';
}

function pilihGanti(t, r, b, i) {
  const calon = L.cadangan(k, t, r, b);
  const teks = c => {
    const sebab = [c.samaKelas && 'mengajar kelas ini', c.samaSubjek && 'subjek sama'].filter(Boolean).join(', ');
    return `<option value="${esc(c.guru)}" ${c.guru === b.ganti ? 'selected' : ''}>${esc(c.nama)} (${sebab ? sebab + '; ' : ''}${c.minggu + (c.guru === b.ganti)} ganti minggu ini)</option>`;
  };
  const biasa = calon.filter(c => !c.lebihHad);
  const lebih = calon.filter(c => c.lebihHad);
  // Rekod lama boleh menyimpan guru yang kini tidak lagi layak.
  const lama = b.ganti && !calon.some(c => c.guru === b.ganti) ? `<option value="${esc(b.ganti)}" selected>${esc(L.namaGuru(k, b.ganti))}</option>` : '';
  return `<select id="ganti-${i}" data-ubah="ganti" data-i="${i}" aria-label="Guru ganti waktu ${b.waktu}, ${esc(L.namaKelas(k, b.kelas))}">
    <option value="">${calon.length ? 'Pilih guru ganti' : 'Tiada guru lapang'}</option>${lama}${biasa.map(teks).join('')}
    ${lebih.length ? `<optgroup label="Sudah cukup had sehari">${lebih.map(teks).join('')}</optgroup>` : ''}</select>`;
}

function lukis() {
  for (const j of ['kelas', 'guru']) if (!k[j].some(x => x.id === ui[j])) ui[j] = ikutNama(k[j])[0]?.id || null;
  const fokus = document.activeElement?.id;
  $('#utama').innerHTML = PAPAR[ui.tab]();
  $('#nama-sekolah').textContent = k.sekolah || 'Jadual waktu sekolah';
  for (const b of document.querySelectorAll('nav button')) {
    if (b.dataset.tab === ui.tab) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  if (fokus && !$('#dialog').open) document.getElementById(fokus)?.focus();
}

function pergi(tab) {
  ui.tab = tab;
  history.replaceState(null, '', '#' + tab);
  lukis();
  scrollTo(0, 0);
  $(`nav [data-tab=${tab}]`).scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

// ---------- Dialog petak ----------

const slotPetak = () => k.slot.filter(s => s.kelas === ui.kelas && s.hari === petak.hari && s.waktu === petak.waktu);

function bukaPetak(hari, waktu) {
  petak = { hari, waktu, serentak: false };
  petak.id = slotPetak()[0]?.id || null;
  lukisPetak();
  $('#dialog').showModal();
}

function lukisPetak() {
  const { hari, waktu, id } = petak;
  const slot = slotPetak();
  const s = slot.find(x => x.id === id);
  const guru = ikutNama(k.guru).map(g => {
    const t = L.pertembunganGuru(k, { guru: g.id, hari, waktu }, id)[0];
    const disekat = !t && g.sekat?.includes(hari + '-' + waktu);
    return `<option value="${esc(g.id)}" ${g.id === s?.guru ? 'selected' : ''}>${esc(g.nama)}${t ? ` (mengajar ${esc(L.namaKelas(k, t.kelas))})` : disekat ? ' (waktu disekat)' : ''}</option>`;
  }).join('');
  const baki = k.hari[hari].bil - waktu + 1;
  $('#dialog').innerHTML = `<form data-hantar="petak">
    <div><h2 id="dialog-tajuk">${esc(L.namaKelas(k, ui.kelas))}: ${L.HARI[hari]}, waktu ${waktu}</h2><p class="pudar">${L.julatWaktu(k, hari, waktu)}</p></div>
    ${slot.length > 1 || petak.serentak ? `<div class="tab-kecil">${slot.map(x => `<button type="button" class="btn" data-aksi="pilih-slot" data-id="${esc(x.id)}" aria-pressed="${x.id === id}">${esc(k.subjek.find(y => y.id === x.subjek)?.kod)}</button>`).join('')}${petak.serentak ? '<button type="button" class="btn" aria-pressed="true">Subjek baharu</button>' : ''}</div>` : ''}
    <label class="medan">Subjek<select name="subjek" id="petak-subjek" data-ubah="petak-subjek" required><option value="">Pilih subjek</option>${pilihan(k.subjek, s?.subjek)}</select></label>
    <label class="medan">Guru<select name="guru" id="petak-guru"><option value="">Tiada guru</option>${guru}</select></label>
    <label class="medan">Bilik (pilihan)<input name="bilik" value="${esc(s?.bilik)}" maxlength="40" autocomplete="off"></label>
    ${s ? '' : `<label class="medan">Berapa waktu berturut-turut?<select name="berturut">${Array.from({ length: Math.min(4, baki) }, (_, i) => `<option>${i + 1}</option>`).join('')}</select></label>`}
    <div id="petak-ralat" role="alert"></div>
    <div class="butang"><button class="btn utama">Simpan</button>
      ${s ? '<button type="button" class="btn bahaya" data-aksi="buang-slot">Buang</button>' : ''}
      <button type="button" class="btn" data-aksi="tutup">Batal</button></div>
    ${s ? '<div><button type="button" class="pautan" data-aksi="serentak">Tambah subjek serentak, contohnya Pendidikan Moral</button></div>' : ''}
  </form>`;
}

function tanya(tajuk, isi, butang, fn) {
  $('#dialog').innerHTML = `<div class="isi"><h2 id="dialog-tajuk">${esc(tajuk)}</h2><p>${esc(isi)}</p><div class="butang">
    <button class="btn utama" id="ya">${esc(butang)}</button><button class="btn" data-aksi="tutup">Batal</button></div></div>`;
  $('#ya').addEventListener('click', () => { $('#dialog').close(); fn(); });
  $('#dialog').showModal();
}

const adaData = () => k.guru.length || k.kelas.length || k.slot.length;

function gantiSemua(baharu, mesej) {
  const buat = () => {
    ui.kelas = ui.guru = ui.pilihWaktu = ui.laporan = null;
    ui.sekat = '';
    simpan(() => { k = baharu; }, mesej);
  };
  if (adaData()) tanya('Gantikan data sekarang?', 'Semua guru, kelas, jadual dan rekod ganti pada peranti ini akan digantikan. Muat turun sandaran dahulu jika anda mahu menyimpannya.', 'Gantikan', buat);
  else buat();
}

// ---------- Cetak dan salin ----------

function cetak(helaian) {
  $('#cetak').innerHTML = helaian.map(([tajuk, nota, isi]) => `<section class="helaian"><header><h1>${esc(tajuk)}</h1><div>${esc(nota)}</div></header>${isi}</section>`).join('');
  print();
}
const helaiKelas = c => [c.nama, k.sekolah, gridKelas(c.id, { gabung: true })];
const helaiGuru = g => [g.nama, `${k.sekolah ? k.sekolah + ', ' : ''}${L.bebanGuru(k, g.id)} waktu seminggu`, gridGuru(g.id, { gabung: true })];

function helaiGanti() {
  const hari = L.dariTarikh(ui.tarikh).getDay();
  const r = L.rekodGanti(k, ui.tarikh);
  return ['Guru ganti: ' + L.tarikhPenuh(ui.tarikh), k.sekolah, `<table class="senarai"><thead><tr><th>Waktu</th><th>Masa</th><th>Kelas</th><th>Subjek</th><th>Guru tidak hadir</th><th>Guru ganti</th><th style="width:35mm">Tandatangan</th></tr></thead><tbody>
    ${r.baris.map(b => `<tr><td>${b.waktu}</td><td>${L.julatWaktu(k, hari, b.waktu)}</td><td>${esc(L.namaKelas(k, b.kelas))}${b.bilik ? ` (${esc(b.bilik)})` : ''}</td><td>${esc(namaSubjek(b.subjek))}</td><td>${esc(L.namaGuru(k, b.tiada))}</td><td>${b.ganti ? esc(L.namaGuru(k, b.ganti)) : ''}</td><td></td></tr>`).join('')}</tbody></table>`];
}

function teksGanti() {
  const hari = L.dariTarikh(ui.tarikh).getDay();
  const r = L.rekodGanti(k, ui.tarikh);
  const baris = r.baris.map(b => `${L.julatWaktu(k, hari, b.waktu)} | ${L.namaKelas(k, b.kelas)} | ${k.subjek.find(s => s.id === b.subjek)?.kod || ''}\n${b.ganti ? L.namaGuru(k, b.ganti) : 'BELUM ADA'} (ganti ${L.namaGuru(k, b.tiada)})`);
  return `*Guru ganti: ${L.tarikhPenuh(ui.tarikh)}*\n\n${baris.join('\n\n')}`;
}

// ---------- Tindakan ----------

const rekodBoleh = () => (k.ganti[ui.tarikh] ||= { tiada: [], baris: [] });

const AKSI = {
  undur() { if (sebelum) { ui.laporan = null; k = JSON.parse(sebelum); sebelum = null; const ok = stor.tulis(k); lukis(); toast(ok ? 'Perubahan dibuat asal.' : 'Pelayar tidak dapat menyimpan data.'); } },
  pergi: d => pergi(d.tab),
  langkah(d) {
    const s = ikutNama(k[d.jenis]);
    const i = s.findIndex(x => x.id === ui[d.jenis]);
    ui[d.jenis] = s[(i + +d.n + s.length) % s.length].id;
    lukis();
  },
  petak: d => bukaPetak(+d.hari, +d.waktu),
  tutup: () => $('#dialog').close(),
  async jana() {
    if (kerja) return;
    const saya = kerja = { batal: false };
    const semua = $('#semua').checked;
    $('#dialog').innerHTML = `<div class="isi"><h2 id="dialog-tajuk">Sedang menyusun jadual</h2><progress id="maju" max="1" value="0"></progress>
      <p class="pudar" id="maju-teks">Bermula</p><div class="butang"><button class="btn" data-aksi="tutup">Batal</button></div></div>`;
    $('#dialog').showModal();
    try {
      const r = await jana(k, {
        semua,
        batal: () => saya.batal,
        kemajuan(siap, jumlah) {
          if (saya.batal) return;
          $('#maju').max = jumlah;
          $('#maju').value = siap;
          $('#maju-teks').textContent = siap === jumlah ? 'Semua waktu sudah disusun. Mengemas subjek yang berulang.' : `${siap} daripada ${jumlah} waktu disusun`;
        },
      });
      if (saya.batal) { toast('Penjanaan dibatalkan. Jadual asal kekal.'); return; }
      ui.laporan = {
        jumlah: r.jumlah, ulang: r.ulang,
        gagal: r.gagal.map(g => `${L.namaKelas(k, g.kelas)}: ${namaSubjek(g.subjek)}, blok ${g.n} waktu${g.guru ? ' (' + L.namaGuru(k, g.guru) + ')' : ''}`),
      };
      simpan(() => { k.slot = r.slot; }, 'Jadual dijana.');
    } finally {
      kerja = null;
      if (!saya.batal) $('#dialog').close();
      if (ui.tab === 'jana') lukis();
    }
  },
  'buang-agihan'(d) { ui.laporan = null; simpan(() => { k.agihan = k.agihan.filter(a => a.id !== d.id); }, 'Subjek dibuang daripada agihan kelas ini.'); },
  'salin-agihan'() {
    const asal = k.agihan.filter(a => a.kelas === ui.kelas);
    const ke = k.kelas.filter(c => !k.agihan.some(a => a.kelas === c.id));
    simpan(() => ke.forEach(c => asal.forEach(a => k.agihan.push({
      ...a, id: L.idBaru(), kelas: c.id, guru: null, corak: [...a.corak], serentak: a.serentak && { subjek: a.serentak.subjek, guru: null },
    }))), `Subjek dan blok disalin ke ${ke.length} kelas. Pilih guru bagi setiap kelas.`);
  },
  sekat(d) {
    const [jenis, ...sisa] = ui.sekat.split(':');
    ui.laporan = null;
    simpan(() => {
      const x = k[jenis].find(y => y.id === sisa.join(':'));
      const set = new Set(x.sekat);
      if (!set.delete(d.s)) set.add(d.s);
      x.sekat = [...set];
    });
  },
  'pilih-slot'(d) { petak.id = d.id; petak.serentak = false; lukisPetak(); },
  serentak() { petak.id = null; petak.serentak = true; lukisPetak(); $('#petak-subjek').focus(); },
  'buang-slot'() {
    const { id } = petak;
    $('#dialog').close();
    simpan(() => { k.slot = k.slot.filter(s => s.id !== id); }, 'Pengajaran dibuang.');
  },
  'cetak-kelas': () => cetak([helaiKelas(k.kelas.find(c => c.id === ui.kelas))]),
  'cetak-semua-kelas': () => cetak(ikutNama(k.kelas).map(helaiKelas)),
  'cetak-guru': () => cetak([helaiGuru(k.guru.find(g => g.id === ui.guru))]),
  'cetak-semua-guru': () => cetak(ikutNama(k.guru).map(helaiGuru)),
  'cetak-ganti': () => cetak([helaiGanti()]),
  async 'salin-ganti'() {
    try { await navigator.clipboard.writeText(teksGanti()); toast('Senarai disalin. Tampal dalam WhatsApp.'); } catch { toast('Pelayar tidak membenarkan salinan. Guna Cetak.'); }
  },
  tarikh(d) {
    if (+d.n) {
      if (!L.hariAktif(k).length) return;
      do ui.tarikh = L.tambahHari(ui.tarikh, +d.n); while (!k.hari[L.dariTarikh(ui.tarikh).getDay()].aktif);
    } else ui.tarikh = hariIni();
    ui.pilihWaktu = null;
    lukis();
  },
  'pilih-waktu'(d) { ui.pilihWaktu = d.guru; lukis(); },
  'waktu-tiada'(d) {
    simpan(() => {
      const t = rekodBoleh().tiada[+d.i];
      const semua = Array.from({ length: k.hari[L.dariTarikh(ui.tarikh).getDay()].bil }, (_, i) => i + 1);
      const set = new Set(t.waktu || semua);
      if (!set.delete(+d.w)) set.add(+d.w);
      t.waktu = set.size === semua.length ? null : [...set].sort((a, b) => a - b);
    });
  },
  'buang-tiada'(d) { simpan(() => rekodBoleh().tiada.splice(+d.i, 1), 'Guru dibuang daripada senarai tidak hadir.'); },
  'isi-auto'() {
    simpan(() => { k.ganti[ui.tarikh] = L.isiAutomatik(k, ui.tarikh, rekodBoleh()); });
    const belum = L.rekodGanti(k, ui.tarikh).baris.filter(b => !b.ganti).length;
    toast(belum ? `${belum} kelas tidak dapat diisi kerana tiada guru lapang di bawah had sehari.` : 'Semua kelas sudah ada guru ganti.', true);
  },
  'kosong-ganti'() { simpan(() => rekodBoleh().baris.forEach(b => { b.ganti = null; }), 'Pilihan guru ganti dikosongkan.'); },
  'tab-data'(d) { ui.data = d.id; lukis(); },
  'buang-data'(d) {
    const j = ui.data;
    const x = k[j].find(y => y.id === d.id);
    const terlibat = k.slot.filter(s => s[j] === x.id).length;
    ui.laporan = null;
    simpan(() => {
      k[j] = k[j].filter(y => y !== x);
      if (j === 'guru') {
        for (const a of k.agihan) {
          if (a.guru === x.id) a.guru = null;
          if (a.serentak?.guru === x.id) a.serentak.guru = null;
        }
      } else {
        k.agihan = k.agihan.filter(a => a[j] !== x.id);
        if (j === 'subjek') k.agihan.forEach(a => { if (a.serentak?.subjek === x.id) a.serentak = null; });
      }
      if (j === 'guru') {
        // Pengajaran kekal tanpa guru supaya guru baharu boleh dipilih.
        k.slot.forEach(s => { if (s.guru === x.id) s.guru = null; });
        for (const [t, r] of Object.entries(k.ganti)) if (t >= hariIni()) r.tiada = r.tiada.filter(y => y.guru !== x.id);
      } else k.slot = k.slot.filter(s => s[j] !== x.id);
    }, `${x.nama} dibuang.${terlibat ? ` ${terlibat} waktu ${j === 'guru' ? 'kini tiada guru' : 'turut dibuang'}.` : ''}`);
  },
  sandar() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(k, null, 1)], { type: 'application/json' }));
    a.download = `loceng-${hariIni()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    stor.tarikhSandaran(hariIni());
    lukis();
  },
  'buka-fail': () => $('#fail').click(),
  contoh: () => gantiSemua(dataContoh(), 'Data contoh dimuatkan.'),
  'padam-semua': () => gantiSemua(L.keadaanKosong(), 'Semua data dipadam.'),
};

const UBAH = {
  pilih(e) { ui[e.dataset.jenis] = e.value; lukis(); },
  sekat(e) { ui.sekat = e.value; lukis(); },
  agihan(e) {
    const a = k.agihan.find(x => x.id === e.dataset.id);
    const m = e.dataset.medan;
    const corak = m === 'corak' ? bacaCorak(e.value) : null;
    if (m === 'corak' && !corak) { e.value = a.corak.join('+'); toast('Tulis blok seperti 2+2+1. Setiap blok 1 hingga 6 waktu.'); return; }
    const guru = e.value || null;
    if (guru && (m === 'guru' && a.serentak?.guru === guru || m === 'guru2' && a.guru === guru)) {
      e.value = (m === 'guru' ? a.guru : a.serentak.guru) || '';
      toast('Guru yang sama tidak boleh mengajar dua subjek serentak.');
      return;
    }
    ui.laporan = null;
    simpan(() => {
      if (corak) a.corak = corak;
      else if (m === 'guru') a.guru = guru;
      else if (m === 'guru2') a.serentak.guru = guru;
      else a.serentak = e.value ? { subjek: e.value, guru: null } : null;
    });
  },
  tarikh(e) { if (e.value) { ui.tarikh = e.value; ui.pilihWaktu = null; lukis(); } },
  ganti(e) { simpan(() => { rekodBoleh().baris[+e.dataset.i].ganti = e.value || null; }); },
  sekolah(e) { simpan(() => { k.sekolah = e.value.trim(); }, '', { lukisSemula: false }); },
  had(e) { simpan(() => { k.hadGanti = angka(e, k.hadGanti); }, '', { lukisSemula: false }); },
  hari(e) {
    const h = k.hari[+e.dataset.i];
    const m = e.dataset.medan;
    simpan(() => {
      if (m === 'aktif') h.aktif = e.checked;
      else if (m === 'mula') h.mula = e.value || h.mula;
      else h[m] = angka(e, h[m]);
    }, '', { lukisSemula: false });
    if (m === 'mula') e.value = h.mula;
    $('#luar-grid').innerHTML = notaLuarGrid();
  },
  medan(e) {
    const x = k[ui.data].find(y => y.id === e.dataset.id);
    const m = e.dataset.medan;
    const nilai = e.type === 'checkbox' ? e.checked : e.value.trim();
    if (nilai === '') { e.value = x[m]; return; }
    simpan(() => { x[m] = nilai; }, '', { lukisSemula: false });
  },
  // Cadangkan guru yang sudah mengajar subjek ini di kelas yang sama.
  'petak-subjek'(e) {
    const biasa = k.slot.find(s => s.kelas === ui.kelas && s.subjek === e.value && s.guru);
    $('#petak-guru').value = biasa?.guru || '';
  },
};

function angka(e, lama) {
  const n = Math.round(+e.value);
  const nilai = e.value === '' || !Number.isFinite(n) ? lama : Math.min(+e.max, Math.max(+e.min, n));
  e.value = nilai;
  return nilai;
}

const HANTAR = {
  petak(f) {
    const { hari, waktu, id, serentak } = petak;
    const hasil = L.susunSlot(k, {
      kelas: ui.kelas, hari, waktu, subjek: f.get('subjek'), guru: f.get('guru'), bilik: f.get('bilik'), berturut: +(f.get('berturut') || 1),
    }, { gantiId: id, serentak, benarTembung: f.has('gabungan') });
    if (hasil.slot) {
      $('#dialog').close();
      simpan(() => { k.slot = hasil.slot; }, 'Jadual disimpan.');
      return;
    }
    $('#petak-ralat').innerHTML = hasil.ralat ? `<p class="nota merah">${esc(hasil.ralat)}</p>`
      : `<div class="nota merah"><p>${hasil.tembung.map(t => `${esc(L.namaGuru(k, t.guru))} sudah mengajar ${esc(L.namaKelas(k, t.kelas))} pada waktu ${t.waktu}.`).join('<br>')}</p>
        <label class="tanda"><input type="checkbox" name="gabungan">Ini kelas gabungan, simpan juga</label></div>`;
  },
  agihan(f) {
    const subjek = f.get('subjek');
    const guru = f.get('guru') || null;
    if (k.agihan.some(a => a.kelas === ui.kelas && a.subjek === subjek && a.guru === guru)) { toast('Subjek dan guru ini sudah ada. Ubah blok masanya dalam senarai.'); return; }
    ui.laporan = null;
    simpan(() => k.agihan.push({
      id: L.idBaru(), kelas: ui.kelas, subjek, guru, bilik: '', corak: corakBlok(+f.get('jumlah'), +f.get('saiz')), serentak: null,
    }));
    $('#ag-subjek').focus();
  },
  tiada(f) {
    const guru = f.get('guru');
    if (guru) simpan(() => rekodBoleh().tiada.push({ guru, sebab: f.get('sebab').trim(), waktu: null }));
  },
  tambah(f) {
    const j = ui.data;
    const ada = new Set(k[j].map(x => x.nama.toLowerCase()));
    const nama = [];
    for (const n of f.get('senarai').split(/[\n\t]+/).map(x => x.trim()).filter(Boolean)) {
      if (ada.has(n.toLowerCase())) continue;
      ada.add(n.toLowerCase());
      nama.push(n.slice(0, j === 'kelas' ? 40 : 120));
    }
    if (!nama.length) { toast('Semua nama itu sudah ada dalam senarai.'); return; }
    simpan(() => nama.forEach(n => {
      const x = { id: L.idBaru(), nama: n };
      if (j !== 'subjek') x.sekat = [];
      if (j === 'guru') Object.assign(x, { kod: L.kodGuru(n, k.guru.map(g => g.kod)).slice(0, 24), kecuali: false });
      if (j === 'subjek') Object.assign(x, { kod: (n.includes(' ') ? n.split(/\s+/).map(y => y[0]).join('') : n.slice(0, 3)).toUpperCase().slice(0, 12), warna: '#475569' });
      k[j].push(x);
    }), `${nama.length} ${j} ditambah.`);
  },
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-aksi], nav [data-tab]');
  if (!b) return;
  if (b.dataset.aksi) AKSI[b.dataset.aksi](b.dataset);
  else pergi(b.dataset.tab);
});
document.addEventListener('change', e => { UBAH[e.target.dataset.ubah]?.(e.target); });
document.addEventListener('submit', e => {
  const jenis = e.target.dataset.hantar;
  if (!jenis) return;
  e.preventDefault();
  HANTAR[jenis](new FormData(e.target));
});
$('#dialog').addEventListener('close', () => {
  if (kerja) kerja.batal = true;
  if (petak) document.getElementById(`p-${petak.hari}-${petak.waktu}`)?.focus();
  petak = null;
});
$('#fail').addEventListener('change', async e => {
  const fail = e.target.files[0];
  e.target.value = '';
  if (!fail) return;
  try {
    gantiSemua(L.bersihkan(JSON.parse(await fail.text())), 'Sandaran dibuka.');
  } catch {
    toast('Fail ini bukan fail sandaran Loceng, atau failnya rosak.');
  }
});
addEventListener('hashchange', () => { const t = location.hash.slice(1); if (TAB.includes(t) && t !== ui.tab) pergi(t); });
stor.apabilaTabLainBerubah(() => { k = stor.muat().k; sebelum = null; if (!$('#dialog').open) lukis(); });

lukis();
if (permulaan.rosak) toast('Data lama tidak dapat dibaca. Buka fail sandaran anda di Tetapan.');
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
