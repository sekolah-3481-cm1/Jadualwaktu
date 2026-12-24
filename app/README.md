# Loceng: jadual waktu sekolah

Aplikasi web untuk jadual kelas, jadual guru dan guru ganti. Ditulis dari awal untuk sekolah ini; tidak memakai kod atau reka bentuk VisiJadual Pro, dan `LICENSE` di folder utama (milik VisiJadual Pro) tidak meliputi folder `app/` ini.

## Cara guna

1. **Tetapan**: nama sekolah, hari persekolahan, masa mula, bilangan waktu dan rehat bagi setiap hari.
2. **Data sekolah**: tampal senarai guru dan kelas, satu nama setiap baris.
3. **Jadual kelas**: klik petak, pilih subjek dan guru. Aplikasi memberi amaran jika guru sudah mengajar kelas lain pada waktu itu.
4. **Jadual guru**: terbina sendiri daripada jadual kelas.
5. **Guru ganti**: pilih tarikh, tandakan guru tidak hadir, kemudian tekan **Isi automatik** atau pilih sendiri. Senarai boleh dicetak atau disalin untuk WhatsApp.

Guru ganti dicadangkan mengikut: lapang pada waktu itu, belum cukup had sehari, paling sedikit mengganti minggu itu, mengajar kelas atau subjek yang sama, kemudian paling sedikit mengajar pada hari itu.

## Data

Data disimpan dalam pelayar pada peranti yang digunakan sahaja. Orang lain yang membuka alamat ini tidak nampak jadual anda. Guna **Tetapan → Muat turun sandaran** untuk menyimpan salinan atau memindahkannya ke komputer lain.

Repositori ini awam: jangan muat naik fail sandaran yang mengandungi nama guru sebenar.

## Pembangunan

Tiada langkah binaan. Dari folder `app`:

    python3 -m http.server     # buka http://localhost:8000
    node --test tests/logik.test.mjs
