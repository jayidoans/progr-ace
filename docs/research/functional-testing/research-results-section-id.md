## 3.2 Hasil Pengujian Fungsional

Pengujian fungsional ProgrACE dilakukan melalui audit berbasis bukti terhadap implementasi aktual, pengujian otomatis TypeScript, dan pengujian integrasi PostgreSQL. Sebanyak 26 skenario fungsional diidentifikasi berdasarkan alur penggunaan Athlete, Coach, dan Administrator. Dari jumlah tersebut, 21 skenario dapat dieksekusi pada lingkungan lokal, dengan hasil 19 skenario berstatus *pass* dan 2 skenario berstatus *fail*. Satu skenario integrasi Strava langsung berstatus *blocked* karena tidak tersedia lingkungan penyedia eksternal yang terisolasi, sedangkan empat skenario belum diuji karena memerlukan pengujian *end-to-end* atau perangkat PWA. Tidak terdapat skenario yang diklasifikasikan sebagai *historical pass* karena tidak ditemukan catatan eksekusi historis atau CI yang dapat diverifikasi secara independen.

Pada tingkat kasus otomatis, 258 pengujian TypeScript dijalankan dengan 257 hasil berhasil dan satu kegagalan pada pengujian karakterisasi konfigurasi *build*. Pengujian pgTAP pada Supabase lokal menghasilkan 716 assertion berhasil pada 27 berkas, sedangkan satu berkas analitik gagal pada tahap penyusunan fixture sebelum 12 assertion yang direncanakan dijalankan. Kegagalan tersebut berasal dari fixture berbasis `current_date` yang menghasilkan tanggal Prescription di luar batas Training Week ketika pengujian berlangsung pada hari Senin. Pemeriksaan tambahan menggunakan TypeScript compiler dan ESLint berhasil tanpa kesalahan.

Alur utama berbasis bukti—Training Prescription, Activity Evidence, Training Claim, Rule-Based Validation, dan Coach Review—memiliki bukti pengujian otomatis pada lapisan domain dan basis data. Pengujian membuktikan pemisahan Prescription dan Activity, penguncian bukti setelah Claim dikirim, pembentukan validation checks, penanganan bukti parsial atau tidak dapat dievaluasi, serta pembatasan akses lintas Athlete dan Coach. Namun, tampilan akhir feedback kepada Athlete dan keseluruhan alur lintas peran dalam satu sesi browser belum diuji secara *end-to-end*. Oleh karena itu, hasil ini mendukung fungsi domain dan integritas basis data yang diuji, tetapi tidak digunakan untuk menyimpulkan keandalan operasional menyeluruh atau peningkatan performa latihan.

| Status skenario | Jumlah |
|---|---:|
| PASS | 19 |
| FAIL | 2 |
| BLOCKED | 1 |
| NOT TESTED | 4 |
| HISTORICAL PASS | 0 |
| **Total** | **26** |

Pengujian otomatis tersebut tidak diperlakukan sebagai pengganti pengujian *black-box*. Beberapa assertion otomatis dapat mendukung satu skenario fungsional, sementara satu skenario pengguna dapat melibatkan beberapa modul sekaligus. Verifikasi lanjutan diperlukan melalui pengujian browser untuk alur lintas peran, pengujian PWA pada perangkat nyata, dan pengujian Strava menggunakan akun serta lingkungan yang terisolasi.
