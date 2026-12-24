# VisiJadual Pro v2 (Versi Web / GitHub Pages)

Sistem Agihan Waktu & Kawalan Beban Guru — **tanpa Google Sheet dan tanpa Apps Script**.
Semua data berada dalam memori pelayar, dan disimpan/dibuka sebagai **fail ZIP** di komputer pengguna.

## Cara guna

| Tindakan | Butang | Pintasan |
|---|---|---|
| Buka fail data | **Buka** (atau seret & lepas fail ZIP ke halaman) | Ctrl+O |
| Simpan ke fail ZIP | **Simpan** | Ctrl+S |
| Simpan sebagai fail baharu | ikon di sebelah Simpan | Ctrl+Shift+S |
| Mula fail kosong | **Baru** | |
| Simpan / buka di Google Drive | **Drive** (ikon awan) | |
| Urus senarai Guru / Kelas / Subjek | **Data Induk** | |
| Tetapkan slot boleh isi / blok bagi setiap kelas | tab **Slot Masa** → Kelas | |
| Tetapkan slot guru tidak boleh mengajar | tab **Slot Masa** → Guru | |
| Peraturan susunan jadual | tab **Slot Masa** → Peraturan Susunan | |
| Susun jadual automatik, lihat jadual kelas / guru, kunci sesi | tab **Susun Jadual** | |

- Di **Chrome / Edge**, "Simpan" menulis terus ke fail ZIP yang sama selepas kali pertama.
- Di pelayar lain (Safari, Firefox), "Simpan" memuat turun fail ZIP ke folder Downloads.
- Titik kuning pada nama fail / `•` pada tajuk tab = ada perubahan belum disimpan.
- Data turut disimpan sementara dalam pelayar (autosimpan), jadi refresh tidak menghilangkan kerja.
  Tetapi **fail ZIP ialah salinan rasmi** — simpan selalu.
- Kata laluan Mod Edit lalai: `admin123` (tukar di Tetapan). Kata laluan disimpan dalam fail ZIP.
  Ini hanya penghalang daripada tersalah edit, bukan keselamatan sebenar.

## Pasang sebagai aplikasi (PWA)

VisiJadual boleh dipasang seperti aplikasi biasa dan dibuka tanpa internet selepas lawatan pertama.

- **Windows / MacBook (Chrome atau Edge):** klik ikon **Pasang** (skrin dengan anak panah) di hujung bar alamat → **Install**.
- **MacBook (Safari 17+):** menu **File → Add to Dock**.
- **iPad / iPhone (Safari):** butang **Kongsi** → **Tambah ke Skrin Utama**.

Kemas kini baharu dimuat secara automatik apabila aplikasi dibuka ketika ada internet.
Google Drive dan log masuk Google masih memerlukan internet.

> Di iPad/iPhone, aplikasi di Skrin Utama mempunyai storan autosimpan berasingan daripada Safari —
> sentiasa **Simpan fail ZIP** sebelum bertukar antara keduanya.

## Bahasa / Language

Antaramuka kini **English secara lalai**. Tukar ke Bahasa Melayu (atau sebaliknya) melalui ikon Tetapan (gear) > **Language**, atau pada skrin permulaan. Pilihan disimpan dalam pelayar (`vj_lang`).
UI is **English by default**; switch to Bahasa Melayu under Settings (gear) > **Language** or on the start screen. Strings are translated in the `VJI18N` block in `index.html` (add missing ones to `D` / `P`).

## Google Drive

Butang **Drive** (ikon awan di header) dan **Buka dari Google Drive** (skrin permulaan):

- **Simpan ke Drive** — fail pertama kali dicipta di Drive; simpanan seterusnya mengemas kini fail yang sama.
- **Simpan Sebagai fail baharu di Drive** — cipta salinan baharu.
- **Buka dari Drive** — pilih fail ZIP melalui Google Picker (jika Kunci API ditetapkan), atau daripada senarai fail ZIP
  yang pernah dicipta / dibuka oleh VisiJadual.
- Skop akses hanya `drive.file`: aplikasi **tidak** boleh membaca fail lain dalam Drive pengguna. Tiada data melalui pelayan lain.

Laman ini sudah dikonfigurasi dengan projek Google Cloud **VisiJadualPro** (nilai dalam `DRIVE_DEFAULT`).
Semasa aplikasi Google berstatus *Testing*, hanya e-mel dalam senarai **Test users** boleh log masuk
(Google Auth Platform → Audience). Untuk semua pengguna, lengkapkan *Branding* dan tekan **Publish app**.

### Persediaan (untuk fork / projek Google sendiri)

1. [Google Cloud Console](https://console.cloud.google.com/) → cipta projek → *APIs & Services → Library*:
   hidupkan **Google Drive API** dan **Google Picker API**.
2. *OAuth consent screen*: jenis **External**, isi nama aplikasi & e-mel, tambah skop `.../auth/drive.file`.
   Semasa status *Testing*, tambah e-mel pengguna di **Test users** (atau *Publish app* untuk semua pengguna —
   skop `drive.file` tidak memerlukan semakan Google).
   Untuk emel relief: hidupkan **Gmail API** dan tambah skop `.../auth/gmail.send` (skop sensitif: perlu semakan Google sebelum dibuka kepada umum).
3. *Credentials → Create credentials → OAuth client ID* → **Web application** →
   *Authorized JavaScript origins*: `https://cikgumie.github.io` (dan `http://localhost:8765` untuk ujian).
4. *(Pilihan, untuk Google Picker)* *Create credentials → API key*, hadkan kepada Picker API & laman di atas.
   **Nombor Projek** ada di *Project settings* (diperlukan supaya fail yang dipilih boleh dibuka dengan skop `drive.file`).
5. Isi nilai dalam `DRIVE_DEFAULT` di `index.html` (cari `DRIVE_DEFAULT`) supaya semua pengguna terus boleh guna,
   atau setiap pengguna isi sendiri di **Drive → Tetapan sambungan Google** (disimpan dalam pelayar).

> Client ID & Kunci API bukan rahsia (ia dihantar ke pelayar), tetapi hadkan Kunci API kepada laman anda.

## Susun jadual automatik

- Setiap agihan dipecah mengikut **pecahan** (cth `2,2,2`). Agihan tanpa pecahan (pecahan = jumlah masa) dipecah
  sama rata secara automatik jika pilihan *Pecah automatik* ditanda (cth 6 → 2,2,2; 15 → 3,3,3,3,3).
- **Label serentak:** agihan dengan **huruf label yang sama** (cth C1/C2, G1/G2/G3), masa yang sama dan berkongsi
  sekurang-kurangnya satu kelas dijadualkan pada slot yang sama.
- Slot diblok kelas & guru, serta peraturan susunan, sentiasa dipatuhi. Sesi yang tidak muat disenaraikan bersama sebabnya.
- **Hubungan** (butang *Hubungan* dalam tab Susun Jadual) — 30 jenis kekangan antara sesi. Pilih agihan melalui penapis
  subjek / guru / kelas (Kumpulan A, dan Kumpulan B bagi jenis "A & B"):
  - *Waktu & serentak:* mesti serentak · tidak boleh pada waktu yang sama · maks sesi pada satu waktu
  - *Hari:* tidak boleh hari sama · maks/min waktu sehari · maks sesi sehari · maks/min hari seminggu ·
    maks hari berturut-turut · maks hari lapang di antara sesi
  - *Berturut & lompong:* maks waktu berturut-turut · maks/min julat sehari · maks lompong sehari / seminggu
    (termasuk varian kiraan waktu kosong di awal / akhir)
  - *Slot:* hanya / tidak boleh pada slot · tidak boleh bermula / berakhir pada slot · slot A hari ini & slot B hari esok
  - *Susunan A & B:* A tidak diikuti terus oleh B · tidak bersebelahan · A sebelum B (sehari / seminggu) ·
    hari A sebelum hari B · A mesti bersebelahan B
  - Jenis bertanda **lembut** (min, lompong, hari berturut / lapang) diusahakan tetapi tidak dijamin; pelanggaran dilaporkan.
- **Fasa pengoptimuman** (pilihan *Optimum 10/30/90 s*): selepas sesi diletak, penyusun terus mengalih & menukar sesi
  (simulated annealing) untuk mengurangkan lompong kelas, lompong guru, subjek berulang sehari dan beban harian tidak seimbang.
  Kekangan keras, slot diblok, hubungan dan sesi berkunci sentiasa dipatuhi; bilangan sesi diletak tidak berkurang.
- Klik sesi untuk **kunci** — sesi berkunci kekal di tempatnya apabila jadual disusun semula.

## Guru ganti

Tab **Guru Ganti** menggunakan jadual yang telah disusun (tab Susun Jadual).

- **Harian:** pilih tarikh → rekod guru tidak hadir (sepanjang hari atau julat waktu) → sistem mencadangkan guru ganti
  bagi setiap waktu yang terjejas → tukar pilihan jika perlu → **Sahkan & Simpan**. Rekod boleh dibatalkan, dicetak atau dieksport ke Excel.
- **Cadangan adil:** calon disusun mengikut jumlah minit ganti paling rendah (sejak *Mula pengiraan beban* + minit dibawa),
  kemudian tugas ganti paling lama. Hanya rekod yang **disahkan** dikira.
- **Waktu lega:** Auto mengelak relief yang menjadikan guru ada 3 waktu atau lebih berturut-turut, relief kedua pada hari yang sama
  dan hari yang padat. Semua waktu kosong diagih serentak. Pertimbangan ini ada had, jadi guru berjadual padat masih mendapat giliran, cuma kurang kerap.
- Calon Auto mestilah tidak dikecualikan (*Guru untuk Auto*), hadir, tidak mengajar pada waktu itu, slot guru tidak diblok, belum ganti pada waktu yang sama
  dan belum mencapai had tugas ganti sehari (lalai 2).
- **Cetak:** pilihan dan pratonton dahulu (`src/modul/cetak-relief.js`) — kumpul ikut masa / guru tidak hadir / guru ganti, warna guru ganti, potret atau landskap,
  lajur yang dipaparkan, nama ringkas / penuh. Cuba muat satu halaman A4; jika tidak, kumpulan tidak dipecahkan antara halaman. Boleh disimpan sebagai PNG.
  Sebab tidak hadir hanya dicetak jika ditanda.
- **Beban Guru Ganti:** laporan minit & bilangan tugas setiap guru.
- **Guru untuk Auto:** guru yang dikecualikan daripada Auto (masih boleh dipilih manual), had sehari dan minit bawa.
- **Hantar emel:** selepas disahkan, setiap guru ganti menerima satu emel dengan semua waktunya. Pindaan atau pembatalan selepas itu
  dikesan dan hanya guru terlibat ditanda. Sebab guru tidak hadir tidak disebut. Dihantar melalui Gmail pengguna (skop `gmail.send` sahaja).
- **Emel Guru:** alamat emel guru, disimpan dalam fail ZIP. Boleh ditampal dari Excel (nama, emel).
- **Cuti & Laporan:** nama sekolah untuk cetakan, tarikh mula pengiraan, senarai cuti.

## Isi fail ZIP

```
manifest.json        versi format & tarikh simpan
data/guru.json       [ID, Nama Guru, Singkatan, Maksimum Masa]
data/kelas.json      [ID, Nama Kelas, Tingkatan, Guru Kelas]
data/subjek.json     [ID, Nama Subjek, Kod, Masa Per Minggu]
data/transaksi.json  agihan jadual (sama lajur seperti DB_Transaksi lama)
data/arkib.json      sesi arkib
data/tetapan.json    kata laluan pentadbir
data/slot.json       hari, waktu, label blok & slot diblok setiap kelas dan setiap guru
data/peraturan.json  peraturan susunan jadual (sesi subjek sehari, had waktu guru)
data/jadual.json     kedudukan setiap sesi dalam jadual (hari, waktu, dikunci)
data/hubungan.json   hubungan / kekangan antara sesi
data/gantian.json    guru ganti: tetapan, kelayakan guru, guru tidak hadir, cuti, rekod pengesahan
```

## Pindah data dari versi Google Sheet lama

1. Dalam sistem lama, klik **Eksport Excel**.
2. Dalam versi web ini: **Mula Baru** → **Data Induk** → tampal senarai Guru, Kelas & Subjek
   (salin lajur dari helaian `DB_Guru`, `DB_Kelas`, `DB_Subjek` tanpa lajur ID) → **Simpan Senarai**.
3. Klik **Import Excel** dan pilih fail yang dieksport pada langkah 1.
4. Klik **Simpan** untuk menyimpan fail ZIP.

## Muat naik ke GitHub Pages

Laman langsung: https://cikgumie.github.io/visijadualpro/

1. Push ke cawangan `main` — `index.html` dan `.nojekyll` berada di akar repositori.
2. Repositori → **Settings → Pages** → Source: *Deploy from a branch* → Branch: `main` / `(root)`.
3. Selepas 1–2 minit, perubahan tersedia di laman di atas.

> Jangan push fail ZIP data sekolah — `.gitignore` sudah mengecualikan `*.zip`.

Uji di komputer sendiri:

```bash
python3 -m http.server 8765 --directory .
```

## Hak cipta & lesen

© 2026 cikgumie. Hak cipta terpelihara.

Kod ini boleh **dilihat** kerana repositori ini awam, tetapi **tidak boleh disalin, diubah suai, dihos semula
atau diedarkan** tanpa kebenaran bertulis. Penggunaan sistem melalui laman rasmi untuk urusan sekolah sendiri
dibenarkan. Lihat [LICENSE](LICENSE) untuk syarat penuh.
