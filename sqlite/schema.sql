PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS diagnosa (
  kode TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  solusi TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS gejala (
  kode TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  keterangan TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS relasi (
  id INTEGER PRIMARY KEY,
  kode_diagnosa TEXT NOT NULL,
  kode_gejala TEXT NOT NULL,
  cf REAL NOT NULL DEFAULT 0,
  urutan INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (kode_diagnosa) REFERENCES diagnosa(kode) ON UPDATE CASCADE ON DELETE CASCADE,
  FOREIGN KEY (kode_gejala) REFERENCES gejala(kode) ON UPDATE CASCADE ON DELETE CASCADE,
  UNIQUE (kode_diagnosa, kode_gejala)
);

CREATE TABLE IF NOT EXISTS riwayat_hasil (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  urutan INTEGER DEFAULT 0,
  nama_pengguna TEXT DEFAULT '',
  waktu TEXT NOT NULL,
  diagnosa TEXT NOT NULL,
  persen REAL DEFAULT 0,
  hasil_json TEXT DEFAULT '[]',
  gejala_ya_json TEXT DEFAULT '[]',
  semua_jawaban_json TEXT DEFAULT '[]',
  metode TEXT DEFAULT 'Forward Chaining berbasis Decision Tree dan aturan IF-THEN'
);
