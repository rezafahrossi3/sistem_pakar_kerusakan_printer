SISTEM PAKAR IDENTIFIKASI KERUSAKAN PRINTER - SQLITE + RIWAYAT KONSULTASI + NAMA PENGGUNA

Project ini adalah aplikasi desktop Electron untuk diagnosa kerusakan printer.
Metode sistem pakar: Forward Chaining dengan alur Decision Tree dan aturan IF-THEN.
Data diagnosa, gejala, relasi, hasil, dan riwayat konsultasi disimpan di database SQLite lokal.

Fitur utama:
- Dashboard
- Data Diagnosa
- Data Gejala
- Data Relasi / Rule Decision Tree
- Konsultasi dengan input nama pengguna/pelanggan
- Hasil Analisa
- Riwayat Konsultasi
- Filter riwayat: Semua, Hari Ini, 7 Hari Terakhir, dan Pilih Tanggal

Perubahan versi SQLite:
- Supabase dihapus.
- Menu Backup Data tetap dihapus.
- Database memakai SQLite lokal, sehingga aplikasi bisa dipakai tanpa internet.
- File database otomatis dibuat saat aplikasi pertama kali dijalankan.
- Nama pengguna, waktu konsultasi, hasil diagnosa, persentase, gejala Ya, dan detail jawaban tersimpan ke tabel riwayat_hasil.

Lokasi database:
File database dibuat otomatis di folder userData aplikasi, biasanya seperti:
C:\Users\NAMA_USER\AppData\Roaming\Sistem Pakar Printer SQLite\printer.sqlite

Tabel database:
- diagnosa
- gejala
- relasi
- riwayat_hasil

Cara menjalankan:
1. Pastikan Node.js LTS sudah terinstall.
2. Ekstrak project.
3. Buka CMD di folder project.
4. Jalankan npm install.
5. Jalankan npm start.

Cara membuat installer EXE:
1. Pastikan aplikasi sudah bisa jalan dengan npm start.
2. Jalankan npm run build.
3. Hasil installer ada di folder dist.

Catatan:
- Tidak perlu Supabase.
- Tidak perlu supabase-config.json.
- Tidak perlu menjalankan SQL di Supabase.
- Project ini memakai sql.js agar database SQLite bisa berjalan tanpa native module C++ seperti better-sqlite3.
- File printer.sqlite tetap berupa file SQLite dan bisa dibuka menggunakan DB Browser for SQLite.
